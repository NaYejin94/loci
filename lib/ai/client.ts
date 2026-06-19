import { GoogleGenAI } from "@google/genai";

// 키별 GoogleGenAI 클라이언트 캐시.
// SDK는 기본적으로 일시적 오류(네트워크/5xx)를 재시도한다(maxRetries 기본 2).
// 타임아웃은 호출부(generate.ts)에서 AbortSignal로 건다 — 실제 요청 취소.
const clients = new Map<string, GoogleGenAI>();

export function clientFor(apiKey: string): GoogleGenAI {
  let c = clients.get(apiKey);
  if (!c) {
    c = new GoogleGenAI({ apiKey });
    clients.set(apiKey, c);
  }
  return c;
}
