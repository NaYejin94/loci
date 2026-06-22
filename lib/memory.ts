import { prisma } from "@loci/db";

// 재방문 손님의 "기억" — DB에 이미 쌓인 사실만 읽어 요약한다.
// 절대 worry(손님이 적은 고민 텍스트)는 담지 않는다 (개인정보/민감정보 회피).

export type CustomerMemory = {
  visitCount: number;
  daysSinceLast: number | null;
  lastVisit: { mode: string | null; need: string | null; drink: string | null; themeKey: string | null } | null;
  usualDrink: string | null; // 최근 자주 마신 음료
  usualMode: string | null; // 최근 자주 고른 모드
  moodArc: string | null; // 최근 연속으로 반복된 모드 (예: "deadline")
};

const WINDOW = 5; // 최근 몇 회까지 패턴을 본다

export async function getCustomerMemory(card: {
  id: string;
  visitCount: number;
  lastSeenAt: Date;
}): Promise<CustomerMemory> {
  const visits = await prisma.visit.findMany({
    where: { cardId: card.id, stepReached: { in: ["result", "completed"] } },
    orderBy: { createdAt: "desc" },
    take: WINDOW,
    select: { mode: true, need: true, drink: true, themeKey: true },
  });

  const last = visits[0] ?? null;
  const daysSinceLast = card.lastSeenAt
    ? Math.floor((Date.now() - card.lastSeenAt.getTime()) / 86_400_000)
    : null;

  return {
    visitCount: card.visitCount,
    daysSinceLast,
    lastVisit: last
      ? { mode: last.mode, need: last.need, drink: last.drink, themeKey: last.themeKey }
      : null,
    usualDrink: repeated(visits.map((v) => v.drink)),
    usualMode: repeated(visits.map((v) => v.mode)),
    moodArc: streak(visits.map((v) => v.mode)),
  };
}

// 최근 기록에서 같은 값이 3회 이상이면 "늘 그것"으로 본다.
function repeated(vals: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const v of vals) if (v) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: string | null = null;
  let bestN = 0;
  for (const [k, n] of counts) if (n > bestN) ((best = k), (bestN = n));
  return bestN >= 3 ? best : null;
}

// 가장 최근부터 연속으로 같은 모드가 3회 이상이면 그 모드를 반환.
function streak(modes: (string | null)[]): string | null {
  const first = modes[0];
  if (!first) return null;
  let n = 0;
  for (const m of modes) {
    if (m === first) n++;
    else break;
  }
  return n >= 3 ? first : null;
}
