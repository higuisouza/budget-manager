import { TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import { buildCategoryHistory } from "./history";

const movement = (
  month: string,
  totalCents: number,
  overrides: Partial<{
    currencyCode: string;
    categoryId: string | null;
    status: string;
  }> = {},
) => ({
  month,
  totalCents,
  currencyCode: "BRL",
  categoryId: "food",
  status: TransactionStatus.PAID,
  ...overrides,
});

describe("buildCategoryHistory", () => {
  const months = ["2026-05", "2026-06", "2026-07"];

  test("sums settled and scheduled spending per month and averages it", () => {
    const history = buildCategoryHistory(months, "food", [
      movement("2026-05", 3_000),
      movement("2026-07", 1_000),
      movement("2026-07", 2_000, { status: TransactionStatus.WAITING_PAYMENT }),
    ]);

    expect(history).toEqual({
      months,
      currencies: [
        { currencyCode: "BRL", totals: [3_000, 0, 3_000], averageCents: 2_000 },
      ],
    });
  });

  test("ignores cancelled rows, other categories and months outside the window", () => {
    const history = buildCategoryHistory(months, "food", [
      movement("2026-05", 3_000, { status: TransactionStatus.CANCELLED }),
      movement("2026-06", 3_000, { categoryId: "rent" }),
      movement("2026-08", 3_000),
    ]);

    expect(history.currencies).toEqual([]);
  });

  test("keeps currencies apart", () => {
    const history = buildCategoryHistory(months, "food", [
      movement("2026-06", 900, { currencyCode: "USD" }),
      movement("2026-06", 300),
    ]);

    expect(history.currencies.map((c) => [c.currencyCode, c.totals])).toEqual([
      ["BRL", [0, 300, 0]],
      ["USD", [0, 900, 0]],
    ]);
  });
});
