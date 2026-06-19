import { type Lang } from "../../i18n";
import type { Persona } from "../../personas/types";
import type { CustomerMemory } from "../../memory";
import { generateJson, hasGeminiKey } from "../generate";
import { FLOW_LEADINS_SCHEMA, type FlowLeadIns } from "../schemas";
import { nonEmpty } from "../parse";
import { promptsFor } from "../prompts";

export type { FlowLeadIns };

// 플로우 시작 시 단 한 번 호출 → 나비가 각 질문을 던질 때의 "말투(lead-in)"를 캐릭터·맥락에 맞게 생성.
// 질문/선택지 자체는 바꾸지 않는다. worry 내용은 이 시점에 없으므로 입력으로 쓰지 않는다.
// 일부 필드만 와도 그 필드만 살린다 (나머지는 호출부가 정적 i18n으로 폴백).

export async function generateFlowLeadIns(
  persona: Persona,
  memory: CustomerMemory | null,
  season: string | null,
  nickname: string,
  lang: Lang,
): Promise<Partial<FlowLeadIns> | null> {
  if (!hasGeminiKey()) return null;
  try {
    const p = promptsFor(lang);
    const out = await generateJson<Partial<FlowLeadIns>>({
      systemInstruction: p.flowSystem({
        name: persona.name[lang],
        species: persona.species[lang],
        ending: persona.signatureEnding[lang],
        voice: persona.voiceNotes[lang],
      }),
      userContent: p.flowUser({
        nickname,
        returning: !!memory?.lastVisit,
        daysSinceLast: memory?.daysSinceLast ?? null,
        moodArc: memory?.moodArc ?? null,
        season,
      }),
      schema: FLOW_LEADINS_SCHEMA,
    });
    const pack: Partial<FlowLeadIns> = {};
    for (const k of ["drink", "mode", "need", "worry"] as const) {
      if (nonEmpty(out[k])) pack[k] = out[k]!.trim();
    }
    return Object.keys(pack).length ? pack : null;
  } catch (e) {
    console.error("[flowIntro] LLM 실패/지연, 정적 폴백:", (e as Error).message);
    return null;
  }
}
