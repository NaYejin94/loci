import { type Schema } from "@google/genai";
import {
  GEMINI_MODEL,
  GEMINI_TIMEOUT_MS,
  GEMINI_TEMPERATURE,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_THINKING_BUDGET,
  hasGeminiKey,
} from "./config";
import { runLimited } from "./concurrency";
import { clientFor } from "./client";
import { pickKey, markRateLimited, poolSize, keyId } from "./keyPool";
import { parseJsonLoose } from "./parse";

export { hasGeminiKey };

function isRateLimit(e: unknown): boolean {
  const msg = (e as Error)?.message ?? "";
  const status = (e as { status?: number; code?: number })?.status ?? (e as { code?: number })?.code;
  return status === 429 || /\b429\b|RESOURCE_EXHAUSTED|rate.?limit|quota/i.test(msg);
}

// 스키마 강제 JSON 생성. 동시성 제한 + (429 시) 키 회전 + 잘림 감지 + 안전 파싱.
// 실패하면 throw → 호출부(생성기)가 캐릭터 폴백으로 대체한다.
export async function generateJson<T>(args: {
  systemInstruction: string;
  userContent: string;
  schema: Schema;
}): Promise<T> {
  if (!hasGeminiKey()) throw new Error("no GEMINI_API_KEY");

  return runLimited(async () => {
    const keyTries = Math.min(poolSize(), 2) || 1; // 1차 + 429면 키 회전 1회
    let lastErr: unknown;

    for (let i = 0; i < keyTries; i++) {
      const key = pickKey(Date.now());
      if (!key) throw new Error("no available Gemini key");
      // 8초 안에 응답 없으면 요청을 실제로 취소(abort)하고 폴백으로.
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
      try {
        const res = await clientFor(key).models.generateContent({
          model: GEMINI_MODEL,
          contents: args.userContent,
          config: {
            systemInstruction: args.systemInstruction,
            responseMimeType: "application/json",
            responseSchema: args.schema, // 형식 강제 → 머리말/코드펜스 방지
            temperature: GEMINI_TEMPERATURE,
            maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
            thinkingConfig: { thinkingBudget: GEMINI_THINKING_BUDGET },
            abortSignal: controller.signal,
          },
        });

        // 잘린 응답(토큰 한도 도달)은 실패로 간주 → 폴백.
        if (String(res.candidates?.[0]?.finishReason) === "MAX_TOKENS") {
          throw new Error("response truncated (MAX_TOKENS)");
        }
        const text = res.text;
        if (!text) throw new Error("empty response");
        return parseJsonLoose<T>(text);
      } catch (e) {
        lastErr = e;
        // 429 + 다른 키가 있으면 회전해서 한 번 더.
        if (isRateLimit(e) && poolSize() > 1 && i < keyTries - 1) {
          markRateLimited(key, Date.now());
          console.warn(`[ai] 429 on ${keyId(key)} → rotating key`);
          continue;
        }
        throw e;
      } finally {
        clearTimeout(timer);
      }
    }
    throw lastErr;
  });
}
