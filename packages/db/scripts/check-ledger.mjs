// Proves the P0-d ledger model against a LOCAL/throwaway Postgres:
//   - an EarningRule drives the stamp delta (loyalty as data),
//   - the append-only LedgerEntry is written per earn,
//   - the cached Card.stamps reconciles with SUM(ledger.delta).
// Mirrors the result route's transaction sequence (engine logic is unit-tested separately).
//   DATABASE_URL=postgresql://loci:loci@localhost:5432/loci \
//   DIRECT_URL=postgresql://loci:loci@localhost:5432/loci \
//   node packages/db/scripts/check-ledger.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
let ok = true;
const assert = (label, cond) => {
  console.log(`${cond ? "✅" : "❌"} ${label}`);
  if (!cond) ok = false;
};

async function wipe(cafeId) {
  await prisma.ledgerEntry.deleteMany({ where: { cafeId } });
  await prisma.card.deleteMany({ where: { cafeId } });
  await prisma.earningRule.deleteMany({ where: { cafeId } });
}

try {
  const cafe = await prisma.cafe.upsert({
    where: { slug: "ledger-test" },
    update: {},
    create: { slug: "ledger-test", name: "Ledger Test", character: "나비" },
  });
  await wipe(cafe.id);

  // Seed a data-driven rule: +2 stamps per check-in.
  await prisma.earningRule.create({
    data: { cafeId: cafe.id, type: "CHECKIN", active: true, config: { stamps: 2 } },
  });

  // Read active rules the way the route does, derive the delta.
  const rules = await prisma.earningRule.findMany({
    where: { cafeId: cafe.id, active: true, type: "CHECKIN" },
  });
  const delta = Number(rules[0]?.config?.stamps ?? 1);
  assert("rule drives the stamp delta (= 2)", delta === 2);

  // Apply 3 check-ins exactly like the result transaction: bump cached balance + append ledger.
  const card = await prisma.card.create({ data: { code: "NABI-0001", cafeId: cafe.id, stamps: 0 } });
  for (let i = 0; i < 3; i++) {
    await prisma.$transaction(async (tx) => {
      await tx.card.update({ where: { id: card.id }, data: { stamps: { increment: delta } } });
      await tx.ledgerEntry.create({
        data: { cafeId: cafe.id, cardId: card.id, kind: "STAMP", delta, reason: "earn:checkin" },
      });
    });
  }

  const fresh = await prisma.card.findUnique({ where: { id: card.id } });
  const agg = await prisma.ledgerEntry.aggregate({ where: { cardId: card.id }, _sum: { delta: true } });
  assert("cached Card.stamps == 6 (3 check-ins × 2)", fresh.stamps === 6);
  assert("ledger SUM(delta) reconciles with cached balance", (agg._sum.delta ?? 0) === fresh.stamps);

  await wipe(cafe.id);
  await prisma.cafe.delete({ where: { id: cafe.id } });
} catch (e) {
  console.error("ledger check threw:", e);
  ok = false;
} finally {
  await prisma.$disconnect();
}

console.log(ok ? "\nLEDGER OK" : "\nLEDGER FAILED");
process.exit(ok ? 0 : 1);
