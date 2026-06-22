import { prisma } from "@loci/db";
import { CAFE } from "./flow";
import type { Cafe } from "@loci/db";

// Per-slug café cache (long-running server) so we don't round-trip the DB on
// every request. Multi-tenant: each tenant is one Cafe row keyed by its slug.
const bySlug = new Map<string, Cafe>();

/**
 * Resolve a café by its slug — the tenant key carried in `/c/[slug]` URLs.
 * Throws on an unknown slug so a bad tenant can never silently fall through
 * to another café's data.
 */
export async function resolveCafe(slug: string): Promise<Cafe> {
  const hit = bySlug.get(slug);
  if (hit) return hit;
  const cafe = await prisma.cafe.findUnique({ where: { slug } });
  if (!cafe) throw new Error(`Unknown café slug: ${slug}`);
  bySlug.set(slug, cafe);
  return cafe;
}

/**
 * The default prototype café (Café Moment), self-seeding on first call.
 * Transitional: used by surfaces not yet nested under `/c/[slug]` (counter,
 * dashboard). New store code should call {@link resolveCafe} with a slug.
 */
export async function getCafe(): Promise<Cafe> {
  const existing = bySlug.get(CAFE.slug);
  if (existing) return existing;
  const cafe = await prisma.cafe.upsert({
    where: { slug: CAFE.slug },
    update: {},
    create: {
      slug: CAFE.slug,
      name: CAFE.name,
      character: CAFE.character,
      themeKey: "default",
    },
  });
  bySlug.set(cafe.slug, cafe);
  return cafe;
}
