import { GoogleGenerativeAI } from "@google/generative-ai";
import { type CupInput } from "./flow";
import { t, type Lang } from "./i18n";

export type Cup = { cupName: string; nabiLine: string };

// 손님 입력 → 오늘의 한 잔(이름 + 나비의 한마디).
// Gemini 키가 있으면 LLM, 없거나 실패하면 템플릿 폴백.
export async function generateCup(input: CupInput, lang: Lang): Promise<Cup> {
  const key = process.env.GEMINI_API_KEY;
  if (key) {
    try {
      return await viaGemini(key, input, lang);
    } catch (e) {
      console.error("[nabi] Gemini 실패, 폴백 사용:", e);
    }
  }
  return fallback(input, lang);
}

function fallback({ nickname, drink, mode, need }: CupInput, lang: Lang): Cup {
  const s = t(lang);
  const flavor = s.flavor[mode] ?? "";
  const cupName =
    lang === "en"
      ? `${nickname}'s ${flavor} ${drink}`
      : `${nickname}의 ${flavor} ${drink}`;
  return { cupName, nabiLine: s.needLine[need] ?? s.needLine.cheer };
}

async function viaGemini(key: string, input: CupInput, lang: Lang): Promise<Cup> {
  const s = t(lang);
  const flavor = s.flavor[input.mode] ?? input.mode;
  const need = s.needs[input.need] ?? input.need;
  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: { responseMimeType: "application/json", temperature: 1.1 },
  });

  const prompt =
    lang === "en"
      ? `You are "Nabi", a black-cat character living in a café. You sometimes end sentences with "meow", warm and playful.
A customer chatted with you briefly while waiting for their order. Now name the "today's cup" for their cup label, plus one line of encouragement.

Customer:
- Name: ${input.nickname}
- Drink: ${input.drink}
- Mode: ${flavor}
- Needs most: ${need}
- One-line worry: ${input.worry || "(none)"}

Rules:
- cupName: form "${input.nickname}'s ...", a witty cup name weaving in the mode and worry. MUST end with the drink (${input.drink}). Keep it short.
- nabiLine: one warm sentence that empathizes with the worry. End with "meow". ~15 words.
- Avoid cringe; make it genuinely comforting.

Output JSON only: {"cupName": "...", "nabiLine": "..."}`
      : `너는 카페에 사는 까망 고양이 캐릭터 "${s.character}"야. 말끝에 가끔 "냥"을 붙이고, 따뜻하고 장난스러운 말투를 써.
손님이 주문을 기다리는 동안 짧은 대화를 했고, 이제 컵에 붙일 "오늘의 한 잔" 이름과 응원 한마디를 지어줘야 해.

손님 정보:
- 부르는 이름: ${input.nickname}
- 음료: ${input.drink}
- 모드: ${flavor}
- 가장 필요한 것: ${need}
- 한 줄 고민: ${input.worry || "(없음)"}

규칙:
- cupName: "${input.nickname}의 ..." 형태로, 모드와 고민을 살짝 녹인 재치있는 한 잔 이름. 반드시 음료(${input.drink})로 끝낼 것. 12자 내외.
- nabiLine: 고민에 공감하며 건네는 따뜻한 응원 한 문장. "냥"으로 끝낼 것. 40자 내외.
- 과장·오글거림은 피하고, 진짜 위로가 되게.

JSON만 출력: {"cupName": "...", "nabiLine": "..."}`;

  const res = await model.generateContent(prompt);
  const parsed = JSON.parse(res.response.text()) as Partial<Cup>;
  if (!parsed.cupName || !parsed.nabiLine) throw new Error("불완전한 응답");
  return { cupName: parsed.cupName, nabiLine: parsed.nabiLine };
}
