import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@loci/db";
import { asLang } from "@/lib/i18n";
import { resolveCafe } from "@/lib/cafe";
import { getActivePersona } from "@/lib/personas";
import { getCustomerMemory } from "@/lib/memory";
import { generateFlowLeadIns } from "@/lib/ai";
import { seasonLabel } from "@/lib/season";
import { rateLimitOk } from "@/lib/ratelimit";

// 플로우 시작 시 1회 호출 → 캐릭터·맥락에 맞는 질문 lead-in 4개.
// 실패해도 흐름을 막지 않는다 ({} 반환 → 프론트가 정적 i18n으로 폴백).
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // 한도 초과 시에도 흐름은 정적 폴백으로 계속되도록 {} 반환 (429 대신).
  if (!(await rateLimitOk(req, "flow-intro"))) {
    return NextResponse.json({});
  }
  let body: { nickname?: string; cardCode?: string; lang?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({}, { status: 200 });
  }

  const lang = asLang(body.lang);
  const nickname = (body.nickname ?? "").trim().slice(0, 50); // 프롬프트 토큰 방어 (UI 입력은 16자)
  if (!nickname) return NextResponse.json({});

  try {
    const persona = getActivePersona();
    const cafe = await resolveCafe(slug);
    const season = seasonLabel(cafe.themeKey, lang); // 사장이 테마를 설정했을 때만 시즌 언급

    let memory = null;
    if (body.cardCode) {
      const card = await prisma.card.findUnique({
        where: { cafeId_code: { cafeId: cafe.id, code: String(body.cardCode).toUpperCase() } },
      });
      if (card) {
        memory = await getCustomerMemory({
          id: card.id,
          visitCount: card.visitCount,
          lastSeenAt: card.lastSeenAt,
        });
      }
    }

    const leadIns = await generateFlowLeadIns(persona, memory, season, nickname, lang);
    return NextResponse.json({ leadIns: leadIns ?? null });
  } catch (e) {
    console.error("[flow-intro] 실패, 정적 폴백:", e);
    return NextResponse.json({});
  }
}
