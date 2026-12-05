import { TransactionKind, TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import { canDuplicate, duplicateDraft } from "./duplicate";
import type { TransactionRow } from "./transaction";

const WALLET = "aeb0f2c2-0d4c-4f14-9b2b-2b6e63b4dcb5";
const OTHER_WALLET = "b1c2d3e4-0d4c-4f14-9b2b-2b6e63b4dcb5";
const CARD = "1f0f0b2e-6b3c-4c2a-9d51-6a1b2c3d4e5f";
const CATEGORY = "2a0f0b2e-6b3c-4c2a-9d51-6a1b2c3d4e5f";

function row(overrides: Partial<TransactionRow>): TransactionRow {
  return {
    id: "row",
    kind: TransactionKind.EXPENSE,
    status: TransactionStatus.WAITING_PAYMENT,
    name: "Groceries",
    amountCents: 12_345,
    occurrenceDate: "2025-01-02",
    walletId: WALLET,
    walletName: "Checking",
    walletCurrencyCode: "BRL",
    categoryId: CATEGORY,
    categoryName: "Food",
    categoryColor: null,
    creditCardId: null,
    creditCardName: null,
    creditCardBillId: null,
    templateId: "template",
    recurrenceType: null,
    recurrenceInterval: null,
    recurrenceInstallments: null,
    transferGroupId: null,
    notes: "weekly",
    paidAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("duplicateDraft", () => {
  test("copies what the movement is, never when it happened or its status", () => {
    expect(duplicateDraft(row({}))).toEqual({
      shape: "transaction",
      defaults: {
        kind: TransactionKind.EXPENSE,
        name: "Groceries",
        amountCents: 12_345,
        notes: "weekly",
        walletId: WALLET,
        categoryId: CATEGORY,
      },
    });
  });

  test("a card purchase stays on its card", () => {
    expect(
      duplicateDraft(
        row({
          kind: TransactionKind.CREDIT_CARD_PURCHASE,
          walletId: null,
          creditCardId: CARD,
        }),
      ),
    ).toEqual({
      shape: "cardPurchase",
      defaults: {
        name: "Groceries",
        amountCents: 12_345,
        notes: "weekly",
        creditCardId: CARD,
        categoryId: CATEGORY,
      },
    });
  });

  test("a transfer needs both legs, whichever leg was opened", () => {
    const transfer = row({
      kind: TransactionKind.TRANSFER_IN,
      transferGroupId: "group",
      categoryId: null,
    });

    expect(duplicateDraft(transfer)).toBeNull();
    expect(
      duplicateDraft(transfer, [
        { id: "a", kind: TransactionKind.TRANSFER_IN, walletId: OTHER_WALLET },
        { id: "b", kind: TransactionKind.TRANSFER_OUT, walletId: WALLET },
      ]),
    ).toEqual({
      shape: "transfer",
      defaults: {
        name: "Groceries",
        amountCents: 12_345,
        notes: "weekly",
        fromWalletId: WALLET,
        toWalletId: OTHER_WALLET,
      },
    });
  });

  test("a card payment has no duplicate", () => {
    const payment = row({ kind: TransactionKind.CREDIT_CARD_PAYMENT });

    expect(canDuplicate(payment)).toBe(false);
    expect(duplicateDraft(payment)).toBeNull();
  });
});
