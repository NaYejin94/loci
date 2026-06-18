// AI(제미나이) 생성 관련 튜너블 — 한 곳에서 관리한다.
// 모델/지연/창의성/토큰/thinking 예산을 여기서 조정.

export const GEMINI_MODEL = "gemini-2.5-flash";

// 커피 나오기 전(약 1분)에 끝나야 함 — 초과 시 요청을 abort 하고 폴백.
export const GEMINI_TIMEOUT_MS = 8000;

// 컵 이름/한마디 같은 창의적 카피라 다소 높게. (스키마로 형식은 이미 강제됨)
export const GEMINI_TEMPERATURE = 1.0;

// 출력 자체는 짧지만 여유를 둔다.
export const GEMINI_MAX_OUTPUT_TOKENS = 1024;

// flash의 "thinking"을 끈다 (지연·잘림 감소). @google/genai에서 정식 지원.
export const GEMINI_THINKING_BUDGET = 0;

// 참고: 라벨 길이(MAX_CUPNAME/MAX_NABILINE)와 메모리 조회 WINDOW도
// 추후 여기로 모을 수 있다 (이번 범위에서는 각 모듈에 유지).
