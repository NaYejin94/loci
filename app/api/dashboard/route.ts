import { NextResponse } from "next/server";
import { prisma } from "@loci/db";
import { getCafe } from "@/lib/cafe";

// 사장님 화면 — 오늘의 퍼널.
export async function GET() {
  const cafe = await getCafe();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const today = { cafeId: cafe.id, createdAt: { gte: startOfDay } };

  const [
    scanned,
    finished,
    labeled,
    couponsIssued,
    couponsRedeemed,
    newCards,
    shares,
    ratings,
    recent,
  ] = await Promise.all([
    prisma.visit.count({ where: today }),
    prisma.visit.count({ where: { ...today, stepReached: { in: ["result", "completed"] } } }),
    prisma.visit.count({ where: { ...today, labelPrintedAt: { not: null } } }),
    prisma.coupon.count({ where: { cafeId: cafe.id, issuedAt: { gte: startOfDay } } }),
    prisma.coupon.count({ where: { cafeId: cafe.id, redeemedAt: { not: null } } }),
    prisma.card.count({ where: { cafeId: cafe.id, createdAt: { gte: startOfDay } } }),
    prisma.visit.count({ where: { ...today, shared: true } }),
    prisma.visit.findMany({ where: { ...today, rating: { not: null } }, select: { rating: true } }),
    prisma.visit.findMany({
      where: { ...today, cupName: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { card: true },
    }),
  ]);

  const avgRating =
    ratings.length > 0
      ? ratings.reduce((s, r) => s + (r.rating ?? 0), 0) / ratings.length
      : null;

  return NextResponse.json({
    cafe: cafe.name,
    metrics: { scanned, finished, labeled, couponsIssued, couponsRedeemed, newCards, shares },
    avgRating,
    ratingCount: ratings.length,
    recent: recent.map((v) => ({
      cupName: v.cupName,
      cardCode: v.card?.code,
      shared: v.shared,
      rating: v.rating,
    })),
  });
}
