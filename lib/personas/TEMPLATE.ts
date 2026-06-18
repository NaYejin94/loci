import type { Persona } from "./types";

/**
 * TEMPLATE — copy this file to add a new character.
 *
 * Steps:
 *   1. Copy this file, e.g. `lib/personas/lily.ts`.
 *   2. Rename the export and fill every field below (ko + en).
 *   3. Register it in `index.ts`:  PERSONAS = { nabi, lily }.
 *   4. (Optional) make it the active one — see README "How to switch".
 *
 * You never touch `lib/cup.ts` (the prompt/generator) — it reads these fields.
 */
export const template: Persona = {
  key: "template", // unique id used to switch to this character

  name: { ko: "이름", en: "Name" }, // display name
  species: { ko: "동물/사물", en: "animal/thing" }, // what it is, e.g. "강아지" / "dog"
  emoji: "❓", // hero glyph / placeholder for the art set

  // word added to the character's lines, e.g. cat "냥"/"meow", dog "멍"/"woof"
  signatureEnding: { ko: "어미", en: "tic" },

  // 1–2 lines describing the tone/voice — fed into the prompt
  voiceNotes: {
    ko: "말투를 한두 줄로 설명 (예: 따뜻하고 장난스럽게).",
    en: "Describe the tone in 1–2 lines (e.g. warm and playful).",
  },

  // 2–3 in-character examples per language. These lock the voice better than rules.
  fewShot: {
    ko: [
      {
        mode: "deadline",
        need: "cheer",
        drink: "아메리카노",
        worry: "예시 고민",
        cupName: "{이름}의 ... 아메리카노",
        nabiLine: "캐릭터 말투의 응원 한 문장 (어미로 끝내기).",
      },
      {
        mode: "rest",
        need: "calm",
        drink: "라떼",
        worry: "",
        cupName: "{이름}의 ... 라떼",
        nabiLine: "차분하게 위로하는 한 문장 (어미로 끝내기).",
      },
    ],
    en: [
      {
        mode: "deadline",
        need: "cheer",
        drink: "Americano",
        worry: "example worry",
        cupName: "{name}'s ... Americano",
        nabiLine: "One in-character encouraging sentence (end with the tic).",
      },
      {
        mode: "rest",
        need: "calm",
        drink: "Latte",
        worry: "",
        cupName: "{name}'s ... Latte",
        nabiLine: "One calm, reassuring sentence (end with the tic).",
      },
    ],
  },

  // mode key -> flavor word woven into the cup name + used by the fallback
  flavor: {
    focus: { ko: "집중", en: "Focus" },
    refresh: { ko: "기분전환", en: "Refresh" },
    deadline: { ko: "마감", en: "Deadline" },
    chat: { ko: "수다", en: "Chatter" },
    rest: { ko: "휴식", en: "Rest" },
  },

  // need key -> in-character line used when the AI is unavailable (stays in character)
  needLine: {
    idea: { ko: "아이디어 폴백 문장.", en: "Idea fallback line." },
    energy: { ko: "에너지 폴백 문장.", en: "Energy fallback line." },
    calm: { ko: "평온 폴백 문장.", en: "Calm fallback line." },
    cheer: { ko: "응원 폴백 문장.", en: "Cheer fallback line." },
  },
};
