import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// 카운터 대기열: 결과까지 도달했으나 아직 라벨을 출력하지 않은 방문.
export async function GET() {
  const queue = await prisma.visit.findMany({
    where: { cupName: { not: null }, labelPrintedAt: null },
    orderBy: { createdAt: "asc" },
    include: { card: true },
  });
  // 쿠폰 라벨은 생성 시점 언어로 DB에 저장돼 있으니 코드로 조회해 사용.
  const codes = queue.map((v) => v.couponCode).filter((c): c is string => !!c);
  const coupons = codes.length
    ? await prisma.coupon.findMany({ where: { code: { in: codes } } })
    : [];
  const labelByCode = Object.fromEntries(coupons.map((c) => [c.code, c.label]));
  return NextResponse.json({
    queue: queue.map((v) => ({
      id: v.id,
      cupName: v.cupName,
      nabiLine: v.nabiLine,
      coupon: v.couponCode,
      couponLabel: v.couponCode ? labelByCode[v.couponCode] ?? "" : "",
      cardCode: v.card?.code,
      need: v.need,
      createdAt: v.createdAt,
    })),
  });
}

// 라벨 출력 완료 표시.
export async function POST(req: NextRequest) {
  const { visitId } = await req.json();
  if (!visitId) return NextResponse.json({ error: "visitId 필요" }, { status: 400 });
  await prisma.visit.update({
    where: { id: visitId },
    data: { labelPrintedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
