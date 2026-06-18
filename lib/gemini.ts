import {
  GoogleGenerativeAI,
  SchemaType,
  type GenerationConfig,
  type ResponseSchema,
} from "@google/generative-ai";

// Gemini 호출 공통 헬퍼 — cup.ts(컵 생성), greeting.ts(재방문 인사)에서 공유한다.

export { SchemaType };
export type { ResponseSchema };

export const GEMINI_MODEL = "gemini-2.5-flash";
export const GEMINI_TIMEOUT_MS = 8000; // 커피 나오기 전에 끝나야 함 — 느리면 폴백 (flash thinking 여유)

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

// 타임아웃 래퍼 — 느리면 reject, 타이머는 정리한다.
export function withTimeout<T>(p: Promise<T>, ms: number = GEMINI_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<T>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timeout after ${ms}ms`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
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

// Gemini로 스키마 강제 JSON을 생성한다.
// 키가 없으면 throw, 느리면 타임아웃 throw → 호출부에서 폴백 처리.
export async function generateJson<T>(args: {
  systemInstruction: string;
  userContent: string;
  schema: ResponseSchema;
  timeoutMs?: number;
}): Promise<T> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no GEMINI_API_KEY");
  // thinkingBudget:0 → flash의 thinking 비활성화로 지연을 줄인다. (0.24 SDK 타입엔 없어 캐스팅)
  const generationConfig = {
    responseMimeType: "application/json",
    responseSchema: args.schema, // 형태 강제 → 머리말/코드펜스 방지
    temperature: 1.0,
    maxOutputTokens: 1024,
    thinkingConfig: { thinkingBudget: 0 },
  } as GenerationConfig;

  const model = new GoogleGenerativeAI(key).getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction: args.systemInstruction,
    generationConfig,
  });
  const res = await withTimeout(model.generateContent(args.userContent), args.timeoutMs);
  return parseJsonLoose<T>(res.response.text());
}
