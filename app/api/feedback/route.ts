import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@loci/db";

// 체험 종료 신호: 공유 탭, 1탭 평점, 자유 의견.
export async function POST(req: NextRequest) {
  const { visitId, shared, rating, feedback } = await req.json();
  if (!visitId) return NextResponse.json({ error: "visitId 필요" }, { status: 400 });
  await prisma.visit.update({
    where: { id: visitId },
    data: {
      ...(shared !== undefined && { shared }),
      ...(rating !== undefined && { rating }),
      ...(feedback !== undefined && { feedback }),
      stepReached: "completed",
    },
  });
  return NextResponse.json({ ok: true });
}
