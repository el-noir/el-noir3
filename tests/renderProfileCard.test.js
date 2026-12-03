import { describe, expect, it } from "@jest/globals";
import { summarizeContributions } from "../src/cards/profile.js";

const days = (...counts) =>
  counts.map((count, i) => ({
    date: `2026-01-${String(i + 1).padStart(2, "0")}`,
    count,
  }));

describe("summarizeContributions", () => {
  it("keeps the current streak while today has no contributions yet", () => {
    expect(summarizeContributions(days(0, 2, 1, 3, 0))).toStrictEqual({
      total: 6,
      current: 3,
      longest: 3,
      lastActive: "2026-01-04",
    });
  });

  it("breaks the current streak when yesterday had no contributions", () => {
    expect(summarizeContributions(days(4, 4, 0, 0)).current).toBe(0);
  });

  it("counts today when it already has contributions", () => {
    expect(summarizeContributions(days(1, 0, 2, 5)).current).toBe(2);
  });

  it("handles an empty calendar", () => {
    expect(summarizeContributions([])).toStrictEqual({
      total: 0,
      current: 0,
      longest: 0,
      lastActive: null,
    });
  });
});
