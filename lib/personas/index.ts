import type { Persona } from "./types";
import { nabi } from "./nabi";

/**
 * Character registry — the single place that knows which characters exist.
 *
 * MVP: the cat (Nabi) is the only shipped character and the default.
 * To add a character: copy TEMPLATE.ts, fill it in, import it, and add it here.
 * Nothing in the generator (`lib/cup.ts`) changes.
 *
 * Future (deferred): this loader reads characters from a DB / admin instead of
 * this map — the generator still doesn't change. See README.md.
 */
export const DEFAULT_PERSONA_KEY = "nabi";

export const PERSONAS: Record<string, Persona> = {
  nabi,
};

/** Look up a character by key; falls back to the default (cat) if unknown. */
export function getPersona(key?: string | null): Persona {
  return (key && PERSONAS[key]) || PERSONAS[DEFAULT_PERSONA_KEY];
}

/**
 * Resolve the active character.
 * MVP: defaults to the cat. `personaKey` is the single switch point — pass it
 * here (later sourced from a café/DB column) to change the active character
 * without touching any other code.
 */
export function getActivePersona(personaKey?: string | null): Persona {
  return getPersona(personaKey ?? DEFAULT_PERSONA_KEY);
}

export type { Persona } from "./types";
