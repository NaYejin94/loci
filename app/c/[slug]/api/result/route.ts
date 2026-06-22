import { NextRequest, NextResponse } from "next/server";
import { Prisma, prisma } from "@loci/db";
import { resolveCafe } from "@/lib/cafe";
import { generateCup } from "@/lib/ai";
import { getActivePersona } from "@/lib/personas";
import { t, asLang } from "@/lib/i18n";
import { rateLimitOk } from "@/lib/ratelimit";
import { formatCardCode, formatCouponCode, computeCheckinEarn, screenWorry, type StampRule } from "@loci/core";

// 신규 카드 번호 충돌(동시성) 시 트랜잭션을 다시 시도하는 최대 횟수.
// count+1 방식은 한 라운드에 하나씩만 통과하므로, 동시 신규 발급 수보다 넉넉히 둔다.
// (단일 매장 순차 결제엔 1~2회면 충분. 큰 동시 버스트는 추후 원자적 카운터로 교체.)
const MAX_CHECKOUT_ATTEMPTS = 12;

// 다음 나비 카드 번호: NABI-0001, 0002 ... (카페별 순번).
// 트랜잭션 클라이언트로 count → 충돌 시 호출부가 재계산해 재시도한다.
async function nextCardCode(tx: Prisma.TransactionClient, cafeId: string) {
  const n = await tx.card.count({ where: { cafeId } });
  return formatCardCode(n + 1);
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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
  const safeWorry = screenWorry(worry).text; // PIPA: redact PII before LLM + storage
  if (!visitId || !nickname || !mode || !need) {
    return NextResponse.json({ error: "필수 입력 누락" }, { status: 400 });
  }

  try {
    const cafe = await resolveCafe(slug);
    const drinkLabel = s.drinks[drink ?? "etc"] || s.drinks.etc;

    // Loyalty as data: read the café's active stamp rules; the engine maps them to an
    // effect. Falls back to +1 stamp when none are configured, so behavior is unchanged.
    const stampRules: StampRule[] = (
      await prisma.earningRule.findMany({
        where: { cafeId: cafe.id, active: true, type: "CHECKIN" },
      })
    ).map((r) => ({
      type: "CHECKIN" as const,
      stamps: Number((r.config as unknown as { stamps?: number } | null)?.stamps ?? 1),
    }));
    const earn = computeCheckinEarn(stampRules);

    // 1) 오늘의 한 잔 생성 — 활성 캐릭터(persona)로 (Gemini 또는 폴백).
    //    MVP: 기본 캐릭터(고양이). 나중에 카페/DB의 personaKey를 여기로 넘기면 캐릭터가 바뀐다.
    const persona = getActivePersona();
    const cup = await generateCup(
      { nickname, drink: drinkLabel, mode, need, worry: safeWorry },
      persona,
      lang,
    );

    // 2~4) 카드·쿠폰·방문 기록을 한 트랜잭션으로 (부분 실패 시 전체 롤백 → 고아 행 방지).
    //   신규 카드 번호 경쟁(count+1 동시성)으로 unique 충돌(P2002)이 나면
    //   번호를 다시 계산해 트랜잭션을 통째로 재시도한다(최대 12회).
    let checkout: { cardCode: string; stamps: number; cardIsNew: boolean; couponCode: string } | undefined;
    for (let attempt = 0; attempt < MAX_CHECKOUT_ATTEMPTS; attempt++) {
      try {
        checkout = await prisma.$transaction(async (tx) => {
          const existing = cardCode
            ? await tx.card.findUnique({
                where: { cafeId_code: { cafeId: cafe.id, code: String(cardCode).toUpperCase() } },
              })
            : null;

          let c;
          let isNew = false;
          if (existing) {
            c = await tx.card.update({
              where: { id: existing.id },
              data: {
                stamps: { increment: earn.stampDelta },
                visitCount: { increment: 1 },
                lastSeenAt: new Date(),
                nickname: existing.nickname ?? nickname, // 이름 없던 옛 카드 채우기
              },
            });
          } else {
            const code = await nextCardCode(tx, cafe.id);
            c = await tx.card.create({
              data: { code, nickname, cafeId: cafe.id, stamps: earn.stampDelta, visitCount: 1 },
            });
            isNew = true;
          }

          const coupon = formatCouponCode(c.code, visitId);
          await tx.coupon.create({
            data: { code: coupon, cafeId: cafe.id, cardId: c.id, label: s.coupon },
          });

          // Append-only ledger entry — the source of truth for the stamp balance.
          await tx.ledgerEntry.create({
            data: { cafeId: cafe.id, cardId: c.id, kind: "STAMP", delta: earn.stampDelta, reason: earn.reason, visitId },
          });

          // Scope by cafeId so a foreign visitId can't be hijacked into this café's checkout.
          const visitUpdate = await tx.visit.updateMany({
            where: { id: visitId, cafeId: cafe.id },
            data: {
              cardId: c.id,
              stepReached: "result",
              mode,
              need,
              drink: drink ?? null, // 재방문 "늘 마시던 것" 감지용
              themeKey: cafe.themeKey, // 그날 시즌 스냅샷
              worry: safeWorry || null,
              cupName: cup.cupName,
              nabiLine: cup.nabiLine,
              couponCode: coupon,
              cardIsNew: isNew,
            },
          });
          if (visitUpdate.count === 0) {
            // Visit belongs to another café (or doesn't exist) → roll back the whole checkout.
            throw new Error("visit not found for this café");
          }

          return { cardCode: c.code, stamps: c.stamps, cardIsNew: isNew, couponCode: coupon };
        });
        break;
      } catch (e) {
        // 카드 번호 충돌이면 번호 재계산 후 재시도, 그 외/소진 시 던진다.
        if ((e as { code?: string }).code === "P2002" && attempt < MAX_CHECKOUT_ATTEMPTS - 1) continue;
        throw e;
      }
    }
    if (!checkout) throw new Error("checkout failed after retries");

    return NextResponse.json({
      cupName: cup.cupName,
      nabiLine: cup.nabiLine,
      coupon: { code: checkout.couponCode, label: s.coupon },
      card: { code: checkout.cardCode, stamps: checkout.stamps, isNew: checkout.cardIsNew },
      drinkLabel,
    });
  } catch (e) {
    console.error("[result] 처리 실패:", e);
    return NextResponse.json({ error: "생성 실패" }, { status: 500 });
  }
}
