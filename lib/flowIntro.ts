import { type Lang } from "./i18n";
import type { Persona } from "./personas/types";
import type { CustomerMemory } from "./memory";
import { generateJson, hasGeminiKey, SchemaType, type ResponseSchema } from "./gemini";

// 플로우 시작 시 단 한 번 호출 → 나비가 각 질문을 던질 때의 "말투(lead-in)"를 캐릭터·맥락에 맞게 생성.
// 질문/선택지 자체는 바꾸지 않는다. worry "질문"의 말투는 생성하지만,
// 손님의 실제 worry 내용은 이 시점에 없으므로 입력으로 쓰지 않는다.
// 느리거나 실패하면 null → 호출부가 정적 i18n 문구로 폴백.

export type FlowLeadIns = { drink: string; mode: string; need: string; worry: string };

const SCHEMA: ResponseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    drink: { type: SchemaType.STRING },
    mode: { type: SchemaType.STRING },
    need: { type: SchemaType.STRING },
    worry: { type: SchemaType.STRING },
  },
  required: ["drink", "mode", "need", "worry"],
};

export async function generateFlowLeadIns(
  persona: Persona,
  memory: CustomerMemory | null,
  season: string | null,
  nickname: string,
  lang: Lang,
): Promise<FlowLeadIns | null> {
  if (!hasGeminiKey()) return null;
  try {
    const out = await generateJson<Partial<FlowLeadIns>>({
      systemInstruction: buildSystem(persona, lang),
      userContent: buildUser(memory, season, nickname, lang),
      schema: SCHEMA,
    });
    if (out.drink && out.mode && out.need && out.worry) {
      return { drink: out.drink, mode: out.mode, need: out.need, worry: out.worry };
    }
  } catch (e) {
    console.error("[flowIntro] LLM 실패/지연, 정적 폴백:", (e as Error).message);
  }
  return null;
}

function buildSystem(persona: Persona, lang: Lang): string {
  const name = persona.name[lang];
  const species = persona.species[lang];
  const ending = persona.signatureEnding[lang];
  const voice = persona.voiceNotes[lang];

  if (lang === "en") {
    return `You are "${name}", a ${species} café character. Voice: ${voice}
A customer is about to go through 4 quick taps. Write the SHORT line you say when asking each step. Keep the MEANING of each question the same — only your wording/personality changes.

The 4 lines:
- drink: ask what they'll drink today.
- mode: ask what mood/mode they're in. (Greet by name here, but DON'T reuse the same compliment every time.)
- need: ask what they need most today.
- worry: invite them to type one short line about what's on their mind.

Rules:
- One short sentence each, warm and in character, ending with "${ending}".
- Lightly reflect ONLY the context you're given (first-time vs returning, their recent pattern) — subtly, don't list facts.
- NEVER assume the customer's job, student status, exams, age, or that they observe any holiday. They could be anyone.
- Only mention a season/period if one is explicitly provided in the context below. If none is given, do NOT reference any season, holiday, or exams at all.
- Do NOT mention specific drinks/modes/needs they haven't chosen yet. Never invent facts.

Output JSON only: {"drink":"...","mode":"...","need":"...","worry":"..."}`;
  }

  return `너는 카페에 사는 ${species} 캐릭터 "${name}"야. 말투: ${voice}
손님이 곧 4번의 탭을 진행해. 각 단계를 물어볼 때 네가 건네는 짧은 말(lead-in)을 지어줘. 질문의 의미는 그대로 두고, 말투/표현만 바꿔.

4개의 말:
- drink: 오늘 뭘 마실지 묻기.
- mode: 지금 어떤 모드/기분인지 묻기. (여기서 이름을 부르되, 매번 똑같은 칭찬은 쓰지 마.)
- need: 오늘 가장 필요한 게 뭔지 묻기.
- worry: 지금 마음에 걸리는 걸 한 줄로 적어보라고 권하기.

규칙:
- 각각 한 문장, 따뜻하고 캐릭터다운 말투, "${ending}"으로 끝낼 것.
- 주어진 맥락(첫 방문/재방문, 최근 패턴)만 은근히 반영해 — 사실을 나열하지 말 것.
- 손님의 직업·학생 여부·시험·나이·명절 여부를 절대 단정하지 마. 누구든 올 수 있어.
- 시즌/시기는 아래 맥락에 명시적으로 주어졌을 때만 언급해. 주어지지 않았다면 시즌·명절·시험 얘기는 절대 하지 마.
- 아직 고르지 않은 음료/모드/필요는 언급하지 마. 없는 사실을 지어내지 마.

JSON만 출력: {"drink":"...","mode":"...","need":"...","worry":"..."}`;
}

function buildUser(
  memory: CustomerMemory | null,
  season: string | null,
  nickname: string,
  lang: Lang,
): string {
  // 재방문 판정: 카운터(visitCount)는 방문 종료 시 증가해 한 박자 늦으므로,
  // "직전 완료 방문(lastVisit)이 있는가"로 판단한다.
  const returning = !!memory?.lastVisit;
  if (lang === "en") {
    return `Context:
- Customer name: ${nickname}
- ${returning ? `Returning customer${memory!.daysSinceLast != null ? ` (last seen ~${memory!.daysSinceLast} days ago)` : " (has been here before)"}` : "First-time visitor"}
- Recent pattern: ${memory?.moodArc ? `often in ${memory.moodArc} mode lately` : "none"}
- Season provided by owner: ${season ?? "none"}

Write the 4 lead-in lines.`;
  }
  return `맥락:
- 손님 이름: ${nickname}
- ${returning ? `재방문 손님${memory!.daysSinceLast != null ? ` (약 ${memory!.daysSinceLast}일 만에 다시 옴)` : " (전에 온 적 있음)"}` : "첫 방문 손님"}
- 최근 패턴: ${memory?.moodArc ? `요즘 ${memory.moodArc} 모드가 잦음` : "없음"}
- 사장이 설정한 시즌: ${season ?? "없음"}

4개의 lead-in 문장을 지어줘.`;
}
