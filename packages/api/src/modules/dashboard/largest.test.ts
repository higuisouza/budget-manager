import { TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import { pickLargestExpenses } from "./largest";

const row = (id: string, walletCurrencyCode: string, status: string = TransactionStatus.PAID) => ({
  id,
  walletCurrencyCode,
  status,
});

describe("pickLargestExpenses", () => {
  test("keeps the first rows of each currency, in order, and drops the status", () => {
    const result = pickLargestExpenses(
      [row("a", "BRL"), row("b", "USD"), row("c", "BRL"), row("d", "BRL")],
      2,
    );

    expect(result).toEqual([
      { id: "a", walletCurrencyCode: "BRL" },
      { id: "b", walletCurrencyCode: "USD" },
      { id: "c", walletCurrencyCode: "BRL" },
    ]);
  });

  test("skips cancelled rows", () => {
    const result = pickLargestExpenses(
      [row("a", "BRL", TransactionStatus.CANCELLED), row("b", "BRL")],
      1,
    );

    expect(result.map((r) => r.id)).toEqual(["b"]);
  });
});
