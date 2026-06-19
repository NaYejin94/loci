import { type CupInput } from "../../flow";
import { t, type Lang } from "../../i18n";
import type { Persona } from "../../personas/types";
import { generateJson, hasGeminiKey } from "../generate";
import { CUP_SCHEMA, type Cup } from "../schemas";
import { nonEmpty } from "../parse";
import { promptsFor } from "../prompts";

export type { Cup };

// 손님 입력 + 캐릭터(Persona) → 오늘의 한 잔(이름 + 한마디).
// 캐릭터는 하드코딩하지 않는다 — 프롬프트/폴백 모두 persona에서 만든다.

const MAX_CUPNAME = 40; // 62×29mm 라벨에 들어가도록 길이 제한
const MAX_NABILINE = 80;

const SENSITIVE = [
  /자살/, /죽고\s*싶/, /자해/, /suicid/i, /kill myself/i, /self[-\s]?harm/i, /end it all/i,
]; // best-effort 가드 — 우회 가능. 민감 입력은 LLM/라벨로 보내지 않는다.

function sanitizeWorry(w: string | undefined): string {
  const text = (w ?? "").trim().slice(0, 120);
  if (!text) return "";
  if (SENSITIVE.some((re) => re.test(text))) return "";
  return text;
}

export async function generateCup(input: CupInput, persona: Persona, lang: Lang): Promise<Cup> {
  if (hasGeminiKey()) {
    try {
      const cup = await viaGemini(input, persona, lang);
      return clamp(cup); // LLM 출력은 길이 신뢰 불가 → 라벨 크기에 맞춰 자른다
    } catch (e) {
      console.error("[cup] LLM 실패/지연, 폴백 사용:", (e as Error).message);
    }
  }
  return fallback(input, persona, lang); // 폴백은 신뢰 텍스트 → 자르지 않음
}

function clamp(cup: Cup): Cup {
  return { cupName: trunc(cup.cupName, MAX_CUPNAME), nabiLine: trunc(cup.nabiLine, MAX_NABILINE) };
}
function trunc(s: string, n: number): string {
  const v = (s ?? "").trim();
  return v.length <= n ? v : v.slice(0, n - 1).trimEnd() + "…";
}

// 캐릭터별 폴백 — LLM 없이도 말투 유지. 어떤 경우에도 빈 문자열을 내지 않는다.
function fallback({ nickname, drink, mode, need }: CupInput, persona: Persona, lang: Lang): Cup {
  const s = t(lang);
  const flavor = persona.flavor[mode]?.[lang] ?? "";
  const cupNameRaw =
    lang === "en" ? `${nickname}'s ${flavor} ${drink}` : `${nickname}의 ${flavor} ${drink}`;
  const cupName = cupNameRaw.replace(/\s+/g, " ").trim() || drink || s.cupFallbackName;
  const line =
    persona.needLine[need]?.[lang] || persona.needLine.cheer?.[lang] || s.cupFallbackLine;
  return { cupName, nabiLine: line };
}

async function viaGemini(input: CupInput, persona: Persona, lang: Lang): Promise<Cup> {
  const s = t(lang);
  const p = promptsFor(lang);
  const name = persona.name[lang];
  const species = persona.species[lang];
  const ending = persona.signatureEnding[lang];
  const voice = persona.voiceNotes[lang];
  const flavor = persona.flavor[input.mode]?.[lang] ?? input.mode;
  const need = s.needs[input.need] ?? input.need;
  const worry = sanitizeWorry(input.worry);
  const examples = persona.fewShot[lang]
    .map(
      (ex) =>
        `[mode=${ex.mode}, need=${ex.need}, drink=${ex.drink}, worry="${ex.worry}"] -> {"cupName": ${JSON.stringify(
          ex.cupName,
        )}, "nabiLine": ${JSON.stringify(ex.nabiLine)}}`,
    )
    .join("\n");

  const parsed = await generateJson<Partial<Cup>>({
    systemInstruction: p.cupSystem({ name, species, ending, voice, examples }),
    userContent: p.cupUser({ name, species, nickname: input.nickname, drink: input.drink, flavor, need, worry }),
    schema: CUP_SCHEMA,
  });
  // 공백만 있는 응답도 거른다 (빈 라벨 방지) — 트림 후 검증.
  if (!nonEmpty(parsed.cupName) || !nonEmpty(parsed.nabiLine)) {
    throw new Error("빈/불완전 응답");
  }
  return { cupName: parsed.cupName.trim(), nabiLine: parsed.nabiLine.trim() };
}
