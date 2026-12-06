import { describe, expect, it } from "vitest";
import { formatPkr } from "./api";

describe("formatPkr", () => {
  it("formats numbers", () => {
    expect(formatPkr(7990)).toContain("7,990");
  });
  it("handles null", () => {
    expect(formatPkr(null)).toBe("");
  });
});
