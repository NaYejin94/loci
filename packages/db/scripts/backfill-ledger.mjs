// One-time, IDEMPOTENT backfill: give every existing card a ledger entry that
// accounts for its current cached Card.stamps, so the append-only ledger becomes
// the source of truth without losing prototype data. Safe to re-run (skips cards
// that already have ledger entries). Run against the target DB's DATABASE_URL.
//   DATABASE_URL=... DIRECT_URL=... node packages/db/scripts/backfill-ledger.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
try {
  const cards = await prisma.card.findMany({ select: { id: true, cafeId: true, stamps: true } });
  let created = 0;
  let skipped = 0;
  for (const c of cards) {
    const existing = await prisma.ledgerEntry.count({ where: { cardId: c.id } });
    if (existing > 0 || c.stamps <= 0) {
      skipped++;
      continue;
    }
    await prisma.ledgerEntry.create({
      data: { cafeId: c.cafeId, cardId: c.id, kind: "STAMP", delta: c.stamps, reason: "backfill" },
    });
    created++;
  }
  console.log(`backfill complete: created ${created}, skipped ${skipped} (of ${cards.length} cards)`);
} catch (e) {
  console.error("backfill failed:", e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
