# 나비의 한 잔 — thinking notes

> My working notes on what this thing is, where it can win, and where it can die.
> Not a spec. Just thinking out loud before I write more code. — Max

## TL;DR of my current thinking

The tech is the easy part. QR → decision tree → one LLM call → print queue. Any of us
ships that in a week and none of it is a moat. **The product is the design** — the
character, the voice, the cup label. That's what makes someone photograph the cup and
post it. So the creative work is ~80% of the *ceiling*.

But design is the ceiling, not the floor. There's a boring 20% — counter operations —
that gates everything. Best 나비 line in the world scores zero if the label prints on the
wrong cup, or arrives after the drink. So the order of work is: **make the rails
bulletproof and invisible, then pour everything into the creative.**

This belongs at a design company. The "every café wants its own character" problem is a
weakness for a pure-SaaS startup and a strength for us.

## The make-or-break problems

### 1. Counter operation is the real product, and it's the weakest link
Everything upstream is easy. The magic only lands if the right label prints and lands on
the right cup, *while the barista is slammed during rush.*
- **Label ↔ cup ↔ customer matching.** Need an ordering key (drink + name + timestamp).
  Staff still has to eyeball-match. Wrong cup = the magic inverts into "this place is a mess."
- **Staff labor.** A busy barista will not reliably peel-and-stick a custom label per cup.
  This is the silent killer of in-store gimmicks. 5 extra seconds of human attention per
  cup at the worst possible moment.
- **Printer ↔ website integration.** Current `window.print()` is fine for the demo. The
  real question is whether the web app can drive the *leased* label printer reliably in a
  real café — across whatever OS/tablet/PC they have, network vs USB, no IT support on
  site. This is THE technical feasibility question now, not a demo polish item.

### 2. Both core business assumptions are unvalidated
- **"Customers will photograph and post the cup."** This is the entire viral engine and
  it's a guess. If share-rate is 5% not 50%, the marketing ROI collapses.
- **"The NABI-#### number brings them back."** A number you have to screenshot and
  remember is a weak retention hook vs. a real loyalty app. No signup = no contact channel
  = no way to nudge them back. The thing that makes loyalty work is exactly the thing we're
  refusing to collect.

These two are cheap to test in the real world. Worth testing *before* building more.

## Technical problems

- **Latency vs. the 1-minute window.** Gemini + Korean generation + flaky café wifi has to
  finish before the drink does. Keep the template fallback aggressive (timeout ~2–3s →
  fallback, don't make them wait).
- **Membership integrity.** `NABI-0142` with no auth = anyone types your number and farms
  stamps, or collides. Fine for prototype, trivially gameable once "10 stamps = free drink"
  actually matters.
- **Coupon redemption is simulated (no POS).** The dashboard's most persuasive number —
  "7 brownies actually sold" — is the one we can't really measure without POS integration.
  Hardest, least glamorous integration, and it's what proves ROI.
- **Printer fleet ops.** Leasing printers means we own provisioning, paper/label refills,
  breakage, and remote diagnosis across N cafés with no on-site IT. Scales as a hardware
  headache, not just software.

(Resolved, not tracking: LLM output safety → guardrails + curated phrase bank.)

## Business problems

- **Business model: monthly lease of printer + QR/platform.** Recurring fee covers the
  label printer hardware + the platform. This is the model we want. It fits the content
  treadmill (a reason to keep paying) but it means month 2 has to feel worth it, not just
  the install-day novelty.
- **ROI must justify the monthly fee.** Café margins are thin. The money-shot metric
  (incremental dessert sales, real revisits) is what justifies renewal — and it's exactly
  what we can't measure yet without POS. Solve attribution or churn after the novelty fades.
- **Novelty decay.** Delightful on visit 1, invisible by visit 3. Rotating themes mitigate
  it but create a content treadmill — someone writes good 나비 lines every week/season.
- **Bespoke per café.** Every café wants its own character + voice = creative work per
  client. Not self-serve SaaS — but the monthly model + design-company positioning turns
  that into recurring margin instead of a scaling problem.
- **Privacy / PIPA.** "No signup" ≠ "no personal data." We store a nickname + a free-text
  *worry* (emotional data, possibly sensitive). Free-text box catches anything (minors,
  health, self-harm). Need a retention policy, an input content guard, and probably to
  *not* store raw worry text long-term.
- **Hardware + footprint limits.** Only works where a wait exists and a printer fits. Kills
  it for takeout-heavy, drive-through, fast-counter shops.

## Possibilities (where this actually wins)

- **It fits WizPlus.** "Every café wants its own character/voice" is a weakness for a
  pure-SaaS startup but our house skill. Position as **design service + tech layer**, not
  SaaS. The bespoke cost becomes the margin.
- **Sponsored themes = ad inventory.** A beverage/dessert brand sponsors "나비의 겨울 편지"
  and pays for the coupon. The cup label is media we sell twice (to café + to brand).
- **Franchise white-label.** One character, hundreds of locations, centralized content.
  This is where it *does* scale and the per-café-bespoke problem disappears.
- **Aggregate mood data** (privacy-careful) — "your customers are in 마감 모드 every Sunday
  3pm" is a genuine owner insight nobody else has.

## Hard limits

Café-only · wait-window-only · hardware-dependent · labor-dependent at the counter ·
retention capped by a deliberately weak (no-contact) membership.

None are fatal for an internal prototype. But #1 (counter ops) and the two unvalidated
assumptions are what to pressure-test before writing more code.

## Reframe I'm landing on

**Design is the product; the tech is just the rails.** Get the rails reliable enough to be
invisible — counter ops, print, latency fallback — then pour everything into the character
and the cup. Boring-but-bulletproof rails, then maximal creative. That ordering is the
whole game.

The recurring creative work (weekly themes, seasonal voices) is not overhead — it's the
moat (hard to copy a living character with months of personality) and the business model
(a reason for the café to keep paying us). The treadmill is a feature for a design company.
