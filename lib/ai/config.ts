// AI(제미나이) 생성 관련 튜너블 — 한 곳에서 관리한다.

export const GEMINI_MODEL = "gemini-2.5-flash";

// 응답이 8초 안에 안 오면 요청을 abort 하고 폴백으로. (generate.ts에서 AbortSignal로 적용)
export const GEMINI_TIMEOUT_MS = 8000;
// 참고: 일시적 오류(5xx/네트워크) 재시도는 SDK 기본값(maxRetries=2)이 처리한다 — 별도 설정 불필요.

// 동시에 보낼 수 있는 Gemini 호출 수 (버스트로 한도 초과 방지).
export const GEMINI_MAX_CONCURRENCY = 4;
// 429 맞은 키를 쉬게 할 시간.
export const GEMINI_KEY_COOLDOWN_MS = 60_000;

export const GEMINI_TEMPERATURE = 1.0; // 창의적 카피 (형식은 스키마로 강제)
export const GEMINI_MAX_OUTPUT_TOKENS = 1024;
export const GEMINI_THINKING_BUDGET = 0; // flash thinking off → 지연·잘림 감소

// 엔드포인트 레이트리밋 (IP 기준). 카페는 와이파이 공용 IP라 한 IP를 여러 손님이 공유 → 넉넉하게(악용 차단용).
export const RATE_LIMIT = { max: 30, windowMs: 60_000 };

// 키 소스 (우선순위):
//   1) 번호 키 GEMINI_API_KEY_1, _2, _3 ... (가장 읽기 쉬움 — 권장)
//   2) 한 줄 csv GEMINI_API_KEYS="a,b,c"
//   3) 단일 GEMINI_API_KEY
// 서로 다른 프로젝트의 키를 넣으면 429(프로젝트별 한도)를 회피하는 회전 풀이 된다.
const MAX_NUMBERED_KEYS = 10;

export function geminiKeys(): string[] {
  const numbered: string[] = [];
  for (let i = 1; i <= MAX_NUMBERED_KEYS; i++) {
    const k = process.env[`GEMINI_API_KEY_${i}`]?.trim();
    if (k) numbered.push(k);
  }
  if (numbered.length) return numbered;

  const csv = process.env.GEMINI_API_KEYS;
  if (csv && csv.trim()) return csv.split(",").map((k) => k.trim()).filter(Boolean);

  const single = process.env.GEMINI_API_KEY?.trim();
  return single ? [single] : [];
}

export function hasGeminiKey(): boolean {
  return geminiKeys().length > 0;
}
