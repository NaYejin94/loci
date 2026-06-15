<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# loci — 나비의 한 잔 (Nabi's One Cup)

Café-only "emotional marketing" tool. During the ~1 min a customer waits for coffee, they
chat with an AI black-cat character (나비/Nabi) via a table QR. Output: a personalized cup
label (name + encouragement + coupon) that prints at the counter and gets shared on SNS,
plus a **no-signup membership** (a `NABI-####` number) that brings them back.

Full concept: [`pitch.md`](./pitch.md) (KR) / [`pitch-eng.md`](./pitch-eng.md) (EN).
Run/deploy guide: [`README.md`](./README.md).

> **Status: internal prototype.** Goal is to ship something coworkers can try and give
> feedback on (delight/tone, sharing intent, membership loop, dashboard value).

## Stack

- **Next.js 16** (App Router, Turbopack) — full-stack. Route handlers ARE the backend.
- **Prisma 6 + SQLite** (`prisma/dev.db`) locally → Postgres (Neon) only when deployed.
- **Gemini 2.5 Flash** for cup generation, with a **template fallback** when no key.
- **Tailwind v4**. Korean font: Noto Sans KR.

## Architecture

```
client components (app/*/page.tsx)
   │ fetch("/api/...")
   ▼
route handlers (app/api/*/route.ts)   ← the "backend"; Prisma runs here
   ▼
Prisma (lib/db.ts) → prisma/dev.db (SQLite)
```

Surfaces:
- `/nabi` — customer flow (QR entry): name → drink → mode → need → worry → result+label
- `/counter` — label print queue; prints 62×29mm via OS dialog (label portaled to `<body>`)
- `/dashboard` — owner funnel metrics (live)
- `/` — landing + demo links

Key files:
- `lib/flow.ts` — café config + choice keys + `CupInput` type
- `lib/i18n.ts` — **all UI copy + flow data, ko/en** (single source; KO/EN toggle)
- `lib/nabi.ts` — `generateCup()`: Gemini path + template fallback
- `lib/cafe.ts` — `getCafe()` upserts the single hardcoded café (no seed step)
- `components/Lang.tsx` — language context + toggle
- `components/CupLabel.tsx` — the printable 62×29mm label

Data model (`prisma/schema.prisma`): `Cafe`, `Card` (membership, stores `nickname`+`stamps`),
`Visit` (one row per scan — powers the whole funnel), `Coupon`.

## Commands

```bash
pnpm dev                 # localhost:3000
pnpm prisma db push      # apply schema to SQLite
pnpm build               # prod build (also typechecks)
rm prisma/dev.db && pnpm prisma db push   # wipe test data
node scripts/qr.mjs <url>                 # generate a table QR png
```

`.env`: `DATABASE_URL` (sqlite) + `GEMINI_API_KEY` (optional — fallback works without it).

## Conventions / gotchas

- **i18n:** every user-facing string lives in `lib/i18n.ts`. Don't hardcode KR/EN in components.
  Generated content (cup name, Nabi line, coupon, greeting) follows the `lang` passed to the API.
- **Prisma client cache:** after changing `schema.prisma`, restart `pnpm dev` — the running
  server caches the generated client and won't see new fields otherwise.
- **One dev server only:** Next 16 locks against a second `next dev` in the same dir. Kill the
  old one (`lsof -ti:3000 | xargs kill`) before starting a new one.
- **Printing:** the label is portaled onto `<body>` with class `print-root`; print CSS sets
  `body > :not(.print-root) { display:none }`. Don't use `visibility:hidden` (it kept page
  height and printed 9 blank pages).
- **Deploy:** SQLite can't run on Vercel. Switch `provider = "postgresql"`, set Neon
  `DATABASE_URL`, `prisma db push` once, deploy. `postinstall: prisma generate` is already set.

## Prototype scope (intentionally cut)

Single café hardcoded · coupon redemption simulated (no POS) · dashboard unguarded URL ·
Nabi = decision tree + one LLM call (not a chatbot — cheap, controllable, on-brand).

## Git

AI-VIS org. Conventional commits. No `Co-Authored-By` lines. Never delete migrations.
