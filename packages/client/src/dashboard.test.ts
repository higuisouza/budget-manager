import { describe, expect, test } from "bun:test";

import { type MonthPoint, monthChange } from "./dashboard";

const point = (month: string, income: number, expense: number): MonthPoint => ({
  month,
  incomeCents: income,
  expenseCents: expense,
  netCents: income - expense,
});

describe("monthChange", () => {
  const trend = [point("2026-10", 0, 0), point("2026-11", 10_000, 4_000), point("2026-12", 12_000, 5_000)];

  test("compares the last month with the one before it", () => {
    expect(monthChange(trend, "incomeCents")).toEqual({
      previousMonth: "2026-11",
      percent: 20,
      favourable: true,
      label: "+20%",
    });
  });

  test("more spending is the unfavourable direction", () => {
    expect(monthChange(trend, "expenseCents")).toMatchObject({
      percent: 25,
      favourable: false,
    });
  });

  test("a negative net still moves the right way", () => {
    const losing = [point("2026-11", 1_000, 3_000), point("2026-12", 1_000, 2_000)];

    expect(monthChange(losing, "netCents")).toMatchObject({
      percent: 50,
      favourable: true,
      label: "+50%",
    });
  });

  test("labels a drop with a true minus sign", () => {
    const falling = [point("2026-11", 10_000, 0), point("2026-12", 9_000, 0)];

    expect(monthChange(falling, "incomeCents")?.label).toBe("−10%");
  });

  test("nothing to compare against yields nothing", () => {
    expect(monthChange(trend.slice(0, 2), "incomeCents")).toBeNull();
    expect(monthChange(trend.slice(-1), "incomeCents")).toBeNull();
  });
});
