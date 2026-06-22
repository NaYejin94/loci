// Pure loyalty earning logic — the domain rule, framework- and I/O-free.
// Maps a café's active earning rules to an effect; the caller persists the
// resulting ledger entry + cached balance (keeps @loci/core free of Prisma).

/** A normalized stamp earning rule (parsed from an EarningRule row's config). */
export type StampRule = { type: "CHECKIN"; stamps: number };

/** The effect of applying earning to one card on one event. */
export type EarnEffect = {
  /** Stamps to add to the card's balance (and to record on the ledger). */
  stampDelta: number;
  /** Ledger reason tag, e.g. "earn:checkin". */
  reason: string;
};

/** Default when a café has no configured CHECKIN rule yet (keeps stamps working). */
export const DEFAULT_CHECKIN_STAMPS = 1;

/**
 * Compute the stamp effect for a check-in from a café's active stamp rules.
 * Falls back to +{@link DEFAULT_CHECKIN_STAMPS} when no CHECKIN rule exists, so
 * the mechanic works before any rule rows are seeded.
 */
export function computeCheckinEarn(rules: readonly StampRule[]): EarnEffect {
  const checkin = rules.find((r) => r.type === "CHECKIN");
  const raw = checkin ? checkin.stamps : DEFAULT_CHECKIN_STAMPS;
  // Clamp: a malformed/negative rule value must never poison the balance.
  const stampDelta = Number.isFinite(raw) && raw >= 0 ? raw : DEFAULT_CHECKIN_STAMPS;
  return { stampDelta, reason: "earn:checkin" };
}
