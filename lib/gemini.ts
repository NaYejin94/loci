import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  GEMINI_MODEL,
  GEMINI_TIMEOUT_MS,
  GEMINI_TEMPERATURE,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_THINKING_BUDGET,
} from "./ai-config";

// Gemini 호출 공통 헬퍼 — cup.ts(컵 생성), greeting.ts(재방문 인사), flowIntro.ts(질문 lead-in)에서 공유.
// SDK: @google/genai (구 @google/generative-ai에서 마이그레이션).

// 생성기들이 그대로 컴파일되도록 호환 alias를 유지한다.
export { Type as SchemaType };
export type ResponseSchema = Schema;

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

// 코드펜스("```json")나 "Here is the JSON:" 머리말이 붙어도 본문 JSON만 뽑아 파싱한다.
export function parseJsonLoose<T>(raw: string): T {
  let s = (raw ?? "").trim();
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const start = s.indexOf("{");
  const end = s.lastIndexOf("}");
  if (start !== -1 && end > start) s = s.slice(start, end + 1);
  return JSON.parse(s) as T;
}

// 클라이언트는 한 번만 생성해 재사용 (장기 실행 서버 기준).
let client: GoogleGenAI | null = null;
function getClient(apiKey: string): GoogleGenAI {
  if (!client) client = new GoogleGenAI({ apiKey });
  return client;
}

// Gemini로 스키마 강제 JSON을 생성한다.
// 키가 없으면 throw, 타임아웃이면 요청을 abort 하고 throw → 호출부에서 폴백 처리.
export async function generateJson<T>(args: {
  systemInstruction: string;
  userContent: string;
  schema: ResponseSchema;
  timeoutMs?: number;
}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no GEMINI_API_KEY");

  // 실제 HTTP 요청을 취소할 수 있는 타임아웃 (Promise.race 같은 무의미한 대기 X).
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), args.timeoutMs ?? GEMINI_TIMEOUT_MS);
  try {
    const res = await getClient(key).models.generateContent({
      model: GEMINI_MODEL,
      contents: args.userContent,
      config: {
        systemInstruction: args.systemInstruction,
        responseMimeType: "application/json",
        responseSchema: args.schema, // 형태 강제 → 머리말/코드펜스 방지
        temperature: GEMINI_TEMPERATURE,
        maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
        thinkingConfig: { thinkingBudget: GEMINI_THINKING_BUDGET }, // thinking off → 지연 감소
        abortSignal: controller.signal,
      },
    });
    const text = res.text;
    if (!text) throw new Error("빈 응답");
    return parseJsonLoose<T>(text);
  } finally {
    clearTimeout(timer);
  }
}
