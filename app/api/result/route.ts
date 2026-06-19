import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCafe } from "@/lib/cafe";
import { generateCup } from "@/lib/ai";
import { getActivePersona } from "@/lib/personas";
import { t, asLang } from "@/lib/i18n";
import { rateLimitOk } from "@/lib/ratelimit";

// 다음 나비 카드 번호: NABI-0001, 0002 ... (카페별 순번)
async function nextCardCode(cafeId: string) {
  const n = await prisma.card.count({ where: { cafeId } });
  return `NABI-${String(n + 1).padStart(4, "0")}`;
}

export async function POST(req: NextRequest) {
  if (!(await rateLimitOk(req, "result"))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  // 잘못된 본문(JSON 파싱 실패)은 500이 아니라 400으로.
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { visitId, nickname, drink, mode, need, worry, cardCode } = body as {
    visitId?: string;
    nickname?: string;
    drink?: string;
    mode?: string;
    need?: string;
    worry?: string;
    cardCode?: string;
  };
  const lang = asLang(body.lang);
  const s = t(lang);
  if (!visitId || !nickname || !mode || !need) {
    return NextResponse.json({ error: "필수 입력 누락" }, { status: 400 });
  }

  try {
    const cafe = await getCafe();
    const drinkLabel = s.drinks[drink ?? "etc"] || s.drinks.etc;

    // 1) 오늘의 한 잔 생성 — 활성 캐릭터(persona)로 (Gemini 또는 폴백).
    //    MVP: 기본 캐릭터(고양이). 나중에 카페/DB의 personaKey를 여기로 넘기면 캐릭터가 바뀐다.
    const persona = getActivePersona();
    const cup = await generateCup(
      { nickname, drink: drinkLabel, mode, need, worry: worry ?? "" },
      persona,
      lang,
    );

    // 2) 나비 카드 — 기존 번호로 들어왔으면 도장 추가, 아니면 신규 발급
    let card;
    let cardIsNew = false;
    const existing = cardCode
      ? await prisma.card.findUnique({ where: { code: String(cardCode).toUpperCase() } })
      : null;

    if (existing) {
      card = await prisma.card.update({
        where: { id: existing.id },
        data: {
          stamps: { increment: 1 },
          visitCount: { increment: 1 },
          lastSeenAt: new Date(),
          // 이름이 없던 옛 카드면 이번 기회에 채워둔다
          nickname: existing.nickname ?? nickname,
        },
      });
    } else {
      const code = await nextCardCode(cafe.id);
      card = await prisma.card.create({
        data: { code, nickname, cafeId: cafe.id, stamps: 1, visitCount: 1 },
      });
      cardIsNew = true;
    }

    // 3) 쿠폰 발행 (라벨은 생성 시점 언어로 저장)
    const couponCode = `BRW-${card.code.slice(-4)}-${visitId.slice(-4).toUpperCase()}`;
    await prisma.coupon.create({
      data: { code: couponCode, cafeId: cafe.id, cardId: card.id, label: s.coupon },
    });

    // 4) 방문 마무리
    await prisma.visit.update({
      where: { id: visitId },
      data: {
        cardId: card.id,
        stepReached: "result",
        mode,
        need,
        drink: drink ?? null, // 재방문 "늘 마시던 것" 감지용
        themeKey: cafe.themeKey, // 그날 시즌 스냅샷
        worry: worry ?? null,
        cupName: cup.cupName,
        nabiLine: cup.nabiLine,
        couponCode,
        cardIsNew,
      },
    });

    return NextResponse.json({
      cupName: cup.cupName,
      nabiLine: cup.nabiLine,
      coupon: { code: couponCode, label: s.coupon },
      card: { code: card.code, stamps: card.stamps, isNew: cardIsNew },
      drinkLabel,
    });
  } catch (e) {
    console.error("[result] 처리 실패:", e);
    return NextResponse.json({ error: "생성 실패" }, { status: 500 });
  }
}
