// @loci/db — the persistence adapter. Owns the Prisma schema + client.
// Re-exports the singleton and Prisma's generated types so app code never
// imports @prisma/client directly (Prisma stays confined to this package).
export { prisma } from "./client";
export * from "@prisma/client";
