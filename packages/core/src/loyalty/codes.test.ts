import { describe, it, expect } from "vitest";
import { formatCardCode, formatCouponCode } from "./codes";

// Characterization tests — lock the CURRENT behavior so the Phase 0 refactor
// (extract domain into @loci/core) is provably behavior-preserving.

describe("formatCardCode", () => {
  it("zero-pads a sequence to NABI-####", () => {
    expect(formatCardCode(1)).toBe("NABI-0001");
    expect(formatCardCode(42)).toBe("NABI-0042");
    expect(formatCardCode(142)).toBe("NABI-0142");
  });

  it("does not truncate sequences beyond 4 digits", () => {
    expect(formatCardCode(12345)).toBe("NABI-12345");
  });
});

describe("formatCouponCode", () => {
  it("builds BRW-{card last4}-{visit last4 upper-cased}", () => {
    expect(formatCouponCode("NABI-0142", "ckxyzabcd1234")).toBe("BRW-0142-1234");
  });

  it("upper-cases the visit suffix", () => {
    expect(formatCouponCode("NABI-0007", "visitwxyz")).toBe("BRW-0007-WXYZ");
  });
});
