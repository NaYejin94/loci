import { describe, it, expect } from "vitest";
import { computeCheckinEarn, DEFAULT_CHECKIN_STAMPS } from "./earning";

describe("computeCheckinEarn", () => {
  it("defaults to +1 stamp when no rule is configured (mechanic still works)", () => {
    expect(computeCheckinEarn([])).toEqual({ stampDelta: DEFAULT_CHECKIN_STAMPS, reason: "earn:checkin" });
  });

  it("honors a configured CHECKIN rule (loyalty as data, not code)", () => {
    expect(computeCheckinEarn([{ type: "CHECKIN", stamps: 2 }])).toEqual({
      stampDelta: 2,
      reason: "earn:checkin",
    });
  });

  it("uses the first CHECKIN rule when several exist", () => {
    expect(
      computeCheckinEarn([
        { type: "CHECKIN", stamps: 3 },
        { type: "CHECKIN", stamps: 9 },
      ]).stampDelta,
    ).toBe(3);
  });

  it("clamps a malformed or negative stamp value to the default", () => {
    expect(computeCheckinEarn([{ type: "CHECKIN", stamps: Number.NaN }]).stampDelta).toBe(
      DEFAULT_CHECKIN_STAMPS,
    );
    expect(computeCheckinEarn([{ type: "CHECKIN", stamps: -5 }]).stampDelta).toBe(
      DEFAULT_CHECKIN_STAMPS,
    );
  });
});
