// AI 레이어 공개 표면 — 라우트/페이지는 여기서만 import 한다.
export { generateCup } from "./generators/cup";
export { generateGreeting } from "./generators/greeting";
export { generateFlowLeadIns } from "./generators/flowIntro";
export type { Cup, FlowLeadIns } from "./schemas";
export { hasGeminiKey } from "./config";
