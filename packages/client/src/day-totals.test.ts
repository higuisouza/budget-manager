import { TransactionKind, TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import { dayTotals } from "./day-totals";

const row = (
  kind: TransactionKind,
  amountCents: number,
  overrides: Partial<{ status: string; walletCurrencyCode: string | null }> = {},
) => ({
  kind,
  amountCents,
  status: TransactionStatus.PAID,
  walletCurrencyCode: "BRL",
  ...overrides,
});

describe("dayTotals", () => {
  test("nets income against expenses, card purchases included", () => {
    expect(
      dayTotals([
        row(TransactionKind.INCOME, 10_000),
        row(TransactionKind.EXPENSE, 2_500),
        row(TransactionKind.CREDIT_CARD_PURCHASE, 1_500),
      ]),
    ).toEqual([{ currencyCode: "BRL", netCents: 6_000 }]);
  });

  test("leaves out transfers, card payments and cancelled rows", () => {
    expect(
      dayTotals([
        row(TransactionKind.TRANSFER_OUT, 5_000),
        row(TransactionKind.CREDIT_CARD_PAYMENT, 5_000),
        row(TransactionKind.EXPENSE, 5_000, { status: TransactionStatus.CANCELLED }),
      ]),
    ).toEqual([]);
  });

  test("keeps currencies apart", () => {
    expect(
      dayTotals([
        row(TransactionKind.EXPENSE, 100, { walletCurrencyCode: "USD" }),
        row(TransactionKind.EXPENSE, 300),
      ]),
    ).toEqual([
      { currencyCode: "BRL", netCents: -300 },
      { currencyCode: "USD", netCents: -100 },
    ]);
  });
});
