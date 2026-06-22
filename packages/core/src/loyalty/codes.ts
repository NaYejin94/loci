// Pure formatting helpers for loyalty identifiers.
// Lives in @loci/core (framework-agnostic, no I/O) so it can be unit-tested in
// isolation and shared across delivery surfaces (store, admin, future API).

/** Nabi card number for a per-café sequence position: 1 -> "NABI-0001". */
export function formatCardCode(seq: number): string {
  return `NABI-${String(seq).padStart(4, "0")}`;
}

/**
 * Brownie coupon code from a card code + visit id:
 * ("NABI-0142", "...wxyz") -> "BRW-0142-WXYZ" (visit suffix upper-cased).
 */
export function formatCouponCode(cardCode: string, visitId: string): string {
  return `BRW-${cardCode.slice(-4)}-${visitId.slice(-4).toUpperCase()}`;
}
