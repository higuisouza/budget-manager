import { TransactionKind } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import { balanceAdjustment } from "./balance-adjustment";

describe("balanceAdjustment", () => {
  test("records the gap as income when the bank holds more", () => {
    expect(balanceAdjustment(10_000, 12_500)).toEqual({
      kind: TransactionKind.INCOME,
      amountCents: 2_500,
    });
  });

  test("records the gap as an expense when the bank holds less", () => {
    expect(balanceAdjustment(-1_000, 0 - 3_000)).toEqual({
      kind: TransactionKind.EXPENSE,
      amountCents: 2_000,
    });
  });

  test("records nothing when the balances agree", () => {
    expect(balanceAdjustment(500, 500)).toBeNull();
  });
});
