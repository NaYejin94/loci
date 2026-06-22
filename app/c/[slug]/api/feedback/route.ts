import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@loci/db";
import { resolveCafe } from "@/lib/cafe";

// 체험 종료 신호: 공유 탭, 1탭 평점, 자유 의견.
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cafe = await resolveCafe(slug);
  const { visitId, shared, rating, feedback } = await req.json();
  if (!visitId) return NextResponse.json({ error: "visitId 필요" }, { status: 400 });
  // Scope by cafeId so one café can't overwrite another café's visit (tenant isolation).
  const updated = await prisma.visit.updateMany({
    where: { id: visitId, cafeId: cafe.id },
    data: {
      ...(shared !== undefined && { shared }),
      ...(rating !== undefined && { rating }),
      ...(feedback !== undefined && { feedback }),
      stepReached: "completed",
    },
  });
  if (updated.count === 0) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
