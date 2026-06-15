import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCafe } from "@/lib/cafe";

// QR 진입 시 방문 1건 생성 (퍼널의 "QR 찍은 손님").
export async function POST() {
  const cafe = await getCafe();
  const visit = await prisma.visit.create({
    data: { cafeId: cafe.id, stepReached: "scanned" },
  });
  return NextResponse.json({ visitId: visit.id });
}

// 단계 진행 시 도달 단계/선택값 업데이트 (퍼널 정확도용).
export async function PATCH(req: NextRequest) {
  const { visitId, stepReached, mode, need, worry } = await req.json();
  if (!visitId) return NextResponse.json({ error: "visitId 필요" }, { status: 400 });
  await prisma.visit.update({
    where: { id: visitId },
    data: {
      ...(stepReached && { stepReached }),
      ...(mode !== undefined && { mode }),
      ...(need !== undefined && { need }),
      ...(worry !== undefined && { worry }),
    },
  });
  return NextResponse.json({ ok: true });
}
