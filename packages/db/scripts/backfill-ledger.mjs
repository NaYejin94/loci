// IDEMPOTENT, RECONCILING backfill: make each card's ledger SUM(delta) equal its cached
// Card.stamps by writing the GAP as a single "backfill" entry. Safe to re-run AND safe to
// run after the ledger-writing route is already live (it reconciles the difference rather
// than skipping cards that already have entries). Run against the target DB's DATABASE_URL.
//   DATABASE_URL=... DIRECT_URL=... node packages/db/scripts/backfill-ledger.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
try {
  const cards = await prisma.card.findMany({ select: { id: true, cafeId: true, stamps: true } });
  let reconciled = 0;
  let consistent = 0;
  for (const c of cards) {
    const agg = await prisma.ledgerEntry.aggregate({ where: { cardId: c.id }, _sum: { delta: true } });
    const gap = c.stamps - (agg._sum.delta ?? 0);
    if (gap === 0) {
      consistent++;
      continue;
    }
    await prisma.ledgerEntry.create({
      data: { cafeId: c.cafeId, cardId: c.id, kind: "STAMP", delta: gap, reason: "backfill" },
    });
    reconciled++;
  }
  console.log(`backfill complete: reconciled ${reconciled}, already-consistent ${consistent} (of ${cards.length} cards)`);
} catch (e) {
  console.error("backfill failed:", e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
