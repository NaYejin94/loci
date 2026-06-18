import { t, type Lang } from "./i18n";
import type { Persona } from "./personas/types";
import type { CustomerMemory } from "./memory";
import { generateJson, hasGeminiKey, SchemaType, type ResponseSchema } from "./gemini";

// 재방문 인사 — 캐릭터(persona) 말투로, DB 기억(사실만)을 녹여 따뜻하게 한마디.
// worry는 절대 사용하지 않는다. LLM이 느리거나 실패하면 캐릭터 말투의 템플릿으로 폴백.

const GREETING_SCHEMA: ResponseSchema = {
  type: SchemaType.OBJECT,
  properties: { greeting: { type: SchemaType.STRING } },
  required: ["greeting"],
};

export async function generateGreeting(
  persona: Persona,
  memory: CustomerMemory,
  season: string | null,
  numTail: string, // "0142"
  lang: Lang,
): Promise<string> {
  if (hasGeminiKey()) {
    try {
      const r = await generateJson<{ greeting?: string }>({
        systemInstruction: buildSystem(persona, lang),
        userContent: buildUser(memory, season, numTail, lang),
        schema: GREETING_SCHEMA,
      });
      if (r.greeting?.trim()) return r.greeting.trim();
    } catch (e) {
      console.error("[greeting] LLM 실패/지연, 폴백 사용:", (e as Error).message);
    }
  }
  return fallback(persona, numTail, lang);
}

// 캐릭터 말투의 단순 폴백 인사 (LLM 없이도 동작).
function fallback(persona: Persona, numTail: string, lang: Lang): string {
  const ending = persona.signatureEnding[lang];
  return lang === "en" ? `${numTail}, you're back, ${ending}!` : `${numTail}, 또 왔구나, ${ending}!`;
}

function buildSystem(persona: Persona, lang: Lang): string {
  const name = persona.name[lang];
  const species = persona.species[lang];
  const ending = persona.signatureEnding[lang];
  const voice = persona.voiceNotes[lang];

  if (lang === "en") {
    return `You are "${name}", a ${species} café character. Voice: ${voice}
A returning customer just scanned their card. Write a warm welcome-back greeting (1–2 short sentences) in character.

Rules:
- Reference the given facts NATURALLY (don't list them); pick ONE personal callback (last visit, time gap, or a pattern).
- Ask one short, caring follow-up question.
- End with "${ending}". Stay fully in character as ${name} the ${species}.
- Be warm, not creepy or over-familiar — one callback is plenty. Never invent facts you weren't given.
- NEVER assume the customer's job, student status, exams, age, or that they observe any holiday.
- Only mention a season/period if one is explicitly provided below. If none is given, do NOT reference any season, holiday, or exams.

Output JSON only: {"greeting": "..."}`;
  }

  return `너는 카페에 사는 ${species} 캐릭터 "${name}"야. 말투: ${voice}
재방문 손님이 방금 카드 번호로 들어왔어. 캐릭터 말투로 따뜻한 재방문 인사를 1~2문장으로 지어줘.

규칙:
- 주어진 사실을 자연스럽게 녹여서 (나열하지 말고) 딱 하나만 콕 집어 언급해 (지난 방문/공백 기간/패턴 중 하나).
- 짧고 다정한 안부 질문 하나를 덧붙여.
- "${ending}"으로 끝낼 것. ${name}(${species})의 말투를 끝까지 유지.
- 따뜻하되 과하게 친한 척/소름끼치지 않게 — 콜백은 하나면 충분. 주어지지 않은 사실을 지어내지 마.
- 손님의 직업·학생 여부·시험·나이·명절 여부를 절대 단정하지 마.
- 시즌/시기는 아래에 명시적으로 주어졌을 때만 언급해. 없으면 시즌·명절·시험 얘기는 하지 마.

JSON만 출력: {"greeting": "..."}`;
}

function buildUser(
  memory: CustomerMemory,
  season: string | null,
  numTail: string,
  lang: Lang,
): string {
  const s = t(lang);
  const label = (kind: "modes" | "needs" | "drinks", key: string | null) =>
    key ? s[kind][key] ?? key : lang === "en" ? "unknown" : "모름";

  const last = memory.lastVisit;
  const days =
    memory.daysSinceLast == null
      ? lang === "en"
        ? "unknown"
        : "모름"
      : `${memory.daysSinceLast}`;

  if (lang === "en") {
    return `Returning customer facts:
- Card: NABI-${numTail}
- Previous visits: ${memory.visitCount}
- Days since last visit: ${days}
- Last time: mode=${label("modes", last?.mode ?? null)}, needed=${label("needs", last?.need ?? null)}, drink=${label("drinks", last?.drink ?? null)}
- Usual drink: ${label("drinks", memory.usualDrink)} | usual mode: ${label("modes", memory.usualMode)}
- Recent pattern: ${memory.moodArc ? `often in ${label("modes", memory.moodArc)} lately` : "none"}
- Season provided by owner: ${season ?? "none"}

Write the welcome-back greeting.`;
  }

  return `재방문 손님 정보:
- 카드: NABI-${numTail}
- 이전 방문 횟수: ${memory.visitCount}회
- 마지막 방문 후 경과: ${days}일
- 지난번: 모드=${label("modes", last?.mode ?? null)}, 필요=${label("needs", last?.need ?? null)}, 음료=${label("drinks", last?.drink ?? null)}
- 자주: 음료=${label("drinks", memory.usualDrink)} / 모드=${label("modes", memory.usualMode)}
- 최근 패턴: ${memory.moodArc ? `요즘 ${label("modes", memory.moodArc)}가 잦음` : "없음"}
- 사장이 설정한 시즌: ${season ?? "없음"}

재방문 인사를 지어줘.`;
}
