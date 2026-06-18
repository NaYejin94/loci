import type { Lang } from "@/lib/i18n";

/** A piece of text in both supported languages. */
export type LangText = Record<Lang, string>;

/** One in-character example used for few-shot prompting. */
export type FewShotExample = {
  mode: string; // mode key (focus / refresh / deadline / chat / rest)
  need: string; // need key (idea / energy / calm / cheer)
  drink: string; // drink label as the customer sees it
  worry: string; // a short worry line (may be "")
  cupName: string;
  nabiLine: string;
};

/**
 * A swappable character ("character pack").
 *
 * Everything the AI needs to speak AS this character lives here as DATA — no
 * character is hardcoded in the generator (`lib/cup.ts`). Adding a new
 * character (Lily the flower, Barker the dog, …) = add one of these files.
 *
 * All user-facing fields are bilingual (ko / en).
 */
export type Persona = {
  /** Stable id used to register and switch to this character, e.g. "nabi". */
  key: string;
  /** Display name — "나비" / "Nabi". */
  name: LangText;
  /** What it is — "까망 고양이" / "black cat". */
  species: LangText;
  /** Hero glyph / placeholder for the illustrated expression set. */
  emoji: string;
  /** Word appended to the character's lines — "냥" / "meow". */
  signatureEnding: LangText;
  /** 1–2 lines of tone guidance fed into the prompt. */
  voiceNotes: LangText;
  /** 2–3 in-character examples per language (few-shot). */
  fewShot: Record<Lang, FewShotExample[]>;
  /** mode key -> flavor word used in the cup name + the no-LLM fallback. */
  flavor: Record<string, LangText>;
  /** need key -> in-character encouragement line for the no-LLM fallback. */
  needLine: Record<string, LangText>;
};
