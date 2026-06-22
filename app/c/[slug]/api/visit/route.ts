import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@loci/db";
import { screenWorry } from "@loci/core";
import { resolveCafe } from "@/lib/cafe";

// QR 진입 시 방문 1건 생성 (퍼널의 "QR 찍은 손님").
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cafe = await resolveCafe(slug);
  const visit = await prisma.visit.create({
    data: { cafeId: cafe.id, stepReached: "scanned" },
  });
  return NextResponse.json({ visitId: visit.id });
}

// 단계 진행 시 도달 단계/선택값 업데이트 (퍼널 정확도용).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cafe = await resolveCafe(slug);
  const { visitId, stepReached, mode, need, worry } = await req.json();
  if (!visitId) return NextResponse.json({ error: "visitId 필요" }, { status: 400 });
  // Scope by cafeId so one café can't mutate another café's visit (tenant isolation).
  const updated = await prisma.visit.updateMany({
    where: { id: visitId, cafeId: cafe.id },
    data: {
      ...(stepReached && { stepReached }),
      ...(mode !== undefined && { mode }),
      ...(need !== undefined && { need }),
      ...(worry !== undefined && { worry: screenWorry(worry).text || null }),
    },
  });
  if (updated.count === 0) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
