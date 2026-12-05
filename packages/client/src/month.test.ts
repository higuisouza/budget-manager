import { describe, expect, test } from "bun:test";

import { dailyAllowance } from "./month";

describe("dailyAllowance", () => {
  const today = new Date(2026, 1, 20);

  test("spreads what is left over the days left, today included", () => {
    expect(dailyAllowance(90_000, "2026-02", today)).toEqual({
      cents: 10_000,
      days: 9,
    });
  });

  test("rounds down, so the pace never promises more than is there", () => {
    expect(dailyAllowance(100, "2026-02", today)).toEqual({ cents: 11, days: 9 });
  });

  test("a month ahead has every one of its days", () => {
    expect(dailyAllowance(31_000, "2026-03", today)).toEqual({
      cents: 1_000,
      days: 31,
    });
  });

  test("a past month or nothing left has no pace", () => {
    expect(dailyAllowance(5_000, "2026-01", today)).toBeNull();
    expect(dailyAllowance(0, "2026-02", today)).toBeNull();
    expect(dailyAllowance(-500, "2026-02", today)).toBeNull();
  });

  test("the last day of a leap February is one day", () => {
    expect(dailyAllowance(700, "2028-02", new Date(2028, 1, 29))).toEqual({
      cents: 700,
      days: 1,
    });
  });
});
