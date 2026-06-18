# Characters (personas) — blueprint

The café character (Nabi the cat, or any other) is **data, not code**. The AI that names the cup never
mentions a specific animal — it reads whichever character is active and speaks as that character. So
adding or changing a character means editing **data**, never the prompt logic.

## Three moving parts

1. **The schema — `types.ts`** (`Persona`)
   The one definition of what a character is: name, species, emoji, signature ending (e.g. "meow"/"냥"),
   voice notes, a few in-character examples, and per-mode/per-need fallback lines. All bilingual (ko/en).

2. **The generator — `../cup.ts`** (character-agnostic)
   Builds the AI prompt **from the active character's fields** (system instruction + examples) and, if the
   AI is slow/unavailable, falls back to that character's own lines. It contains **no character details**.

3. **The registry — `index.ts`**
   Lists which characters exist and which one is active. **MVP: the cat (Nabi) is the default.**

## How to add a character

1. Copy `TEMPLATE.ts` → e.g. `lily.ts`; rename the export and fill every field (ko + en).
2. Register it in `index.ts`:
   ```ts
   import { lily } from "./lily";
   export const PERSONAS = { nabi, lily };
   ```
That's it — no changes to `cup.ts` or the prompt.

## How to switch the active character

`getActivePersona(personaKey)` picks the character. With no key it returns the default (cat); pass a key
to switch. Today the key comes from one place (a constant / the call site); later it comes from a DB
column. Change the key → the voice, examples, and fallback all change. The generator is untouched.

## Deferred (not in the MVP)

Loading characters from a **database + admin UI** (so each café/owner adds their own without a deploy),
and rotating characters by season/theme. The registry in `index.ts` is the seam for this: swap the
in-code map for a DB read and nothing else changes.
