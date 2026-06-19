import { t, type Lang } from "../../i18n";
import type { Persona } from "../../personas/types";
import type { CustomerMemory } from "../../memory";
import { generateJson, hasGeminiKey } from "../generate";
import { GREETING_SCHEMA } from "../schemas";
import { promptsFor } from "../prompts";

// 재방문 인사 — 캐릭터(persona) 말투로, DB 기억(사실만)을 녹여 따뜻하게 한마디.
// worry는 절대 사용하지 않는다. 느리거나 실패하면 캐릭터 말투의 템플릿으로 폴백.

export async function generateGreeting(
  persona: Persona,
  memory: CustomerMemory,
  season: string | null,
  numTail: string, // "0142"
  lang: Lang,
): Promise<string> {
  if (hasGeminiKey()) {
    try {
      const p = promptsFor(lang);
      const s = t(lang);
      const lbl = (kind: "modes" | "needs" | "drinks", key: string | null) =>
        key ? s[kind][key] ?? key : lang === "en" ? "unknown" : "모름";
      const last = memory.lastVisit;

      const r = await generateJson<{ greeting?: string }>({
        systemInstruction: p.greetingSystem({
          name: persona.name[lang],
          species: persona.species[lang],
          ending: persona.signatureEnding[lang],
          voice: persona.voiceNotes[lang],
        }),
        userContent: p.greetingUser({
          numTail,
          previousVisits: memory.visitCount,
          daysSinceLast: memory.daysSinceLast,
          lastMode: lbl("modes", last?.mode ?? null),
          lastNeed: lbl("needs", last?.need ?? null),
          lastDrink: lbl("drinks", last?.drink ?? null),
          usualDrink: lbl("drinks", memory.usualDrink),
          usualMode: lbl("modes", memory.usualMode),
          moodArc: memory.moodArc ? lbl("modes", memory.moodArc) : null,
          season,
        }),
        schema: GREETING_SCHEMA,
      });
      if (r.greeting?.trim()) return r.greeting.trim();
    } catch (e) {
      console.error("[greeting] LLM 실패/지연, 폴백 사용:", (e as Error).message);
    }
  }
  return fallback(persona, numTail, lang);
}

// 캐릭터 말투의 단순 폴백 인사 (항상 비어있지 않음). 문구는 i18n에서.
function fallback(persona: Persona, numTail: string, lang: Lang): string {
  return t(lang).greetingFallback(numTail, persona.signatureEnding[lang]);
}
