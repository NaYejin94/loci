import { describe, it, expect } from "vitest";
import { screenWorry, MAX_WORRY_LEN } from "./worry";

describe("screenWorry", () => {
  it("passes clean text through untouched", () => {
    expect(screenWorry("아이디어가 안 떠올라요")).toEqual({
      text: "아이디어가 안 떠올라요",
      redacted: false,
    });
  });

  it("redacts an email before it can be stored or sent to the LLM", () => {
    const r = screenWorry("call me at jun@example.com please");
    expect(r.text).toBe("call me at [removed] please");
    expect(r.redacted).toBe(true);
  });

  it("redacts a phone number", () => {
    const r = screenWorry("내 번호 010-1234-5678 로 연락");
    expect(r.text).toContain("[removed]");
    expect(r.text).not.toContain("1234");
    expect(r.redacted).toBe(true);
  });

  it("trims and caps length", () => {
    const r = screenWorry("  " + "a".repeat(MAX_WORRY_LEN + 50) + "  ");
    expect(r.text.length).toBe(MAX_WORRY_LEN);
  });

  it("treats null/undefined as empty", () => {
    expect(screenWorry(null)).toEqual({ text: "", redacted: false });
    expect(screenWorry(undefined)).toEqual({ text: "", redacted: false });
  });

  it("normalizes full-width digits so a phone number can't bypass redaction", () => {
    const r = screenWorry("내 번호 ０１０１２３４５６７８");
    expect(r.text).toContain("[removed]");
    expect(r.redacted).toBe(true);
  });
});
