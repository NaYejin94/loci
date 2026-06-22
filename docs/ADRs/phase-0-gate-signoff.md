# Phase Gate Sign-off — P0-b + P0-c

**Date:** 2026-06-22
**Scope reviewed:** commits `1f0dd53..c9ea73f` (monorepo extraction `@loci/core`/`@loci/db`;
`/c/[slug]` tenant routing; per-café card identity; cross-tenant write fixes).
**Process:** 4-lens senior review per `PLATFORM_PLAN.md` §6, run as parallel reviewer agents.

## Verdicts
| Lens | Initial | Final |
|---|---|---|
| R1 Architecture & clean code | APPROVE (minors) | ✅ APPROVE |
| R2 Security & multi-tenancy / privacy | **REQUEST_CHANGES** (2 Blockers + 1 Major) | ✅ APPROVE (after fix + re-review) |
| R3 Correctness & data integrity | APPROVE (minors) | ✅ APPROVE |
| R4 Performance & reliability | APPROVE (minors) | ✅ APPROVE |

**Result: GATE PASSED.**

## Blockers/Major fixed before sign-off (commit `c9ea73f`)
- **BLOCKER** `feedback` POST — was updating a `Visit` by raw `visitId` with no `cafeId` check
  (cross-tenant write). Now binds slug → `resolveCafe` → `updateMany({ id, cafeId })`, 404 on no match.
- **BLOCKER** `visit` PATCH — same flaw (also a foreign-`worry` write path). Same fix.
- **MAJOR** `result` — in-transaction `visit.update` not scoped to the café. Now `updateMany`
  scoped by `cafeId`; rolls back the checkout if the visit isn't this café's.
- Verified by `packages/db/scripts/check-isolation.mjs` (now asserts a foreign café writes 0 rows)
  and by R2 re-review (APPROVE).

## Verification at sign-off
`pnpm exec tsc --noEmit` clean · `pnpm test` 4/4 · `pnpm build` green · isolation script: ISOLATION OK
(per-café identity + cross-tenant write blocked), run against a local throwaway Postgres (Neon untouched).

## Tracked follow-ups (accepted as non-blocking, owned by later phases)
- Café `Map` cache invalidation — when owner-config editing ships (P1).
- `Coupon.code` still globally `@unique` → tenant-scope in the same future pass.
- Unknown slug → `notFound()`/404 instead of 500.
- Rate-limit `visit`/`feedback`; fold slug into the rate-limit bucket.
- Put the isolation check in CI (currently a manual `.mjs` needing a live Postgres).
- Move the `result` checkout logic into a `@loci/core` service — P0-d (engine).
- PIPA `worry` content-filter + retention/deletion — P0-e.
- Counter/dashboard tenant-scoping — when their planes are built (P0-e / P1).
- `result` foreign-visit path makes a wasted Gemini call + returns 500 (attacker-only) — cosmetic.
