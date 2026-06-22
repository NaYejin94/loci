// Proves per-café card identity + tenant-scoped lookups against whatever
// DATABASE_URL points at. Intended for a LOCAL/throwaway Postgres only.
//   DATABASE_URL=postgresql://loci:loci@localhost:5432/loci \
//   DIRECT_URL=postgresql://loci:loci@localhost:5432/loci \
//   node packages/db/scripts/check-isolation.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
let ok = true;
const assert = (label, cond) => {
  console.log(`${cond ? "✅" : "❌"} ${label}`);
  if (!cond) ok = false;
};

try {
  const a = await prisma.cafe.upsert({
    where: { slug: "moment" },
    update: {},
    create: { slug: "moment", name: "Café Moment", character: "나비" },
  });
  const b = await prisma.cafe.upsert({
    where: { slug: "blue" },
    update: {},
    create: { slug: "blue", name: "Café Blue", character: "나비" },
  });

  // Clean any prior run.
  await prisma.card.deleteMany({ where: { code: "NABI-0001", cafeId: { in: [a.id, b.id] } } });

  // The bug we fixed: BOTH cafés must be able to mint NABI-0001.
  const ca = await prisma.card.create({ data: { code: "NABI-0001", cafeId: a.id, stamps: 1 } });
  const cb = await prisma.card.create({ data: { code: "NABI-0001", cafeId: b.id, stamps: 1 } });
  assert("both cafés can create their own NABI-0001", ca.id !== cb.id);

  // Tenant-scoped lookup returns the right café's card, never the other's.
  const fa = await prisma.card.findUnique({ where: { cafeId_code: { cafeId: a.id, code: "NABI-0001" } } });
  const fb = await prisma.card.findUnique({ where: { cafeId_code: { cafeId: b.id, code: "NABI-0001" } } });
  assert("scoped lookup returns café A's card", fa?.id === ca.id);
  assert("scoped lookup returns café B's card", fb?.id === cb.id);
  assert("the two cards are distinct rows", fa?.id !== fb?.id);

  // Visit mutations must be scoped by cafeId (the gate's R2 cross-tenant fix).
  const v = await prisma.visit.create({ data: { cafeId: a.id, stepReached: "scanned" } });
  const foreign = await prisma.visit.updateMany({ where: { id: v.id, cafeId: b.id }, data: { rating: 5 } });
  assert("café B canNOT write café A's visit (0 rows)", foreign.count === 0);
  const own = await prisma.visit.updateMany({ where: { id: v.id, cafeId: a.id }, data: { rating: 5 } });
  assert("café A can write its own visit (1 row)", own.count === 1);
  await prisma.visit.delete({ where: { id: v.id } });

  // Cleanup.
  await prisma.card.deleteMany({ where: { code: "NABI-0001", cafeId: { in: [a.id, b.id] } } });
} catch (e) {
  console.error("isolation check threw:", e);
  ok = false;
} finally {
  await prisma.$disconnect();
}

console.log(ok ? "\nISOLATION OK" : "\nISOLATION FAILED");
process.exit(ok ? 0 : 1);
