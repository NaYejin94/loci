import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@loci/db";
import { asLang, t } from "@/lib/i18n";
import { resolveCafe } from "@/lib/cafe";
import { getActivePersona } from "@/lib/personas";
import { getCustomerMemory } from "@/lib/memory";
import { generateGreeting } from "@/lib/ai";
import { seasonLabel } from "@/lib/season";
import { rateLimitOk } from "@/lib/ratelimit";

// 재방문: 번호 입력 → 나비가 "기억하는" 개인 인사 + 도장 현황.
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await rateLimitOk(req, "card"))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const code = req.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  const lang = asLang(req.nextUrl.searchParams.get("lang"));
  if (!code) return NextResponse.json({ error: "code 필요" }, { status: 400 });

  const cafe = await resolveCafe(slug);
  const card = await prisma.card.findUnique({
    where: { cafeId_code: { cafeId: cafe.id, code } },
  });
  if (!card) return NextResponse.json({ found: false });

  const num = code.replace(/^NABI-/, "");

  // DB의 과거 사실(기억)을 불러와 캐릭터 말투로 개인 인사를 만든다.
  // 어느 단계에서 실패해도 정적 템플릿 인사로 폴백 → 재방문 흐름은 끊기지 않는다.
  let greeting: string;
  try {
    const persona = getActivePersona();
    const memory = await getCustomerMemory({
      id: card.id,
      visitCount: card.visitCount,
      lastSeenAt: card.lastSeenAt,
    });
    const season = seasonLabel(cafe.themeKey, lang); // 사장이 테마를 설정했을 때만 시즌 언급
    greeting = await generateGreeting(persona, memory, season, num, lang);
  } catch (e) {
    console.error("[card] 개인 인사 생성 실패, 템플릿 폴백:", e);
    greeting = t(lang).recallGreeting(num);
  }

  return NextResponse.json({
    found: true,
    code: card.code,
    nickname: card.nickname,
    stamps: card.stamps,
    visitCount: card.visitCount,
    greeting,
  });
}
