// Seed a test café + owner user for local auth testing.
//   DATABASE_URL=... DIRECT_URL=... node packages/db/scripts/seed-owner.mjs
// Login: owner@moment.test / password123
import { PrismaClient } from "@prisma/client";
import { scryptSync, randomBytes } from "node:crypto";

// Mirrors lib/auth/password.ts hashPassword (scrypt, "<saltHex>:<hashHex>").
function hashPassword(plain) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

const EMAIL = "owner@moment.test";
const PASSWORD = "password123";
const prisma = new PrismaClient();
try {
  const cafe = await prisma.cafe.upsert({
    where: { slug: "moment" },
    update: {},
    create: { slug: "moment", name: "Café Moment", character: "나비" },
  });
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { passwordHash: hashPassword(PASSWORD), cafeId: cafe.id, role: "OWNER" },
    create: { email: EMAIL, passwordHash: hashPassword(PASSWORD), name: "Owner", role: "OWNER", cafeId: cafe.id },
  });
  console.log(`seeded owner: ${user.email} / ${PASSWORD} (cafe ${cafe.slug})`);
} catch (e) {
  console.error("seed failed:", e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
