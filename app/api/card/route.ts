import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { t, asLang } from "@/lib/i18n";

// 재방문: 번호 입력 → 나비가 알아보는 인사 + 도장 현황.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  const lang = asLang(req.nextUrl.searchParams.get("lang"));
  if (!code) return NextResponse.json({ error: "code 필요" }, { status: 400 });
  const card = await prisma.card.findUnique({ where: { code } });
  if (!card) return NextResponse.json({ found: false });
  const num = code.replace(/^NABI-/, "");
  return NextResponse.json({
    found: true,
    code: card.code,
    nickname: card.nickname,
    stamps: card.stamps,
    visitCount: card.visitCount,
    greeting: t(lang).recallGreeting(num),
  });
}
