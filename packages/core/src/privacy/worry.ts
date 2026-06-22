// PIPA-minded screening for the free-text "worry" a customer types.
// Runs BEFORE the text is stored or sent to the LLM: caps length, and redacts
// obvious PII (emails, phone-/long-digit sequences) so raw personal data never
// reaches Gemini, a printed label, or the database.
//
// Scope note: this is PII redaction + a length cap, not crisis/sensitive-topic
// detection — that needs dedicated safety design and is tracked as a follow-up.

/** Hard cap on stored/forwarded worry length (UI input is ~120 chars). */
export const MAX_WORRY_LEN = 200;

const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
// Phone-ish: 7+ digits, optionally split by spaces/dashes/dots/parens (covers 010-1234-5678, +82..).
const PHONE = /\b\d[\d\s().\-]{6,}\d\b/g;

export type ScreenedWorry = {
  /** The safe text to store / send to the LLM (capped + PII-redacted). */
  text: string;
  /** True if any PII was redacted. */
  redacted: boolean;
};

/** Screen a raw worry string: trim, cap length, redact emails + phone/long-digit runs. */
export function screenWorry(raw: string | null | undefined): ScreenedWorry {
  // NFKC folds full-width digits (０１０ → 010) so the ASCII patterns can't be bypassed.
  const normalized = (raw ?? "").normalize("NFKC").trim();
  // Redact BEFORE capping, so PII straddling the length boundary can't slip through.
  const redacted = normalized.replace(EMAIL, "[removed]").replace(PHONE, "[removed]");
  return { text: redacted.slice(0, MAX_WORRY_LEN), redacted: redacted !== normalized };
}
