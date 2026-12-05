import { TransactionKind, TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import {
  buildTransactionsCsv,
  minorUnitsToDecimal,
} from "./transaction-export";
import { readImportCsv } from "./transaction-import";
import type { TransactionRow } from "./transaction";

function row(overrides: Partial<TransactionRow>): TransactionRow {
  return {
    id: "row",
    kind: TransactionKind.EXPENSE,
    status: TransactionStatus.PAID,
    name: "Groceries",
    amountCents: 15_075,
    occurrenceDate: "2026-12-01",
    walletId: "w",
    walletName: "Checking",
    walletCurrencyCode: "BRL",
    categoryId: "c",
    categoryName: "Food",
    categoryColor: null,
    creditCardId: null,
    creditCardName: null,
    creditCardBillId: null,
    templateId: null,
    recurrenceType: null,
    recurrenceInterval: null,
    recurrenceInstallments: null,
    transferGroupId: null,
    notes: null,
    paidAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("minorUnitsToDecimal", () => {
  test("follows the currency's own number of digits", () => {
    expect(minorUnitsToDecimal(15_075, "BRL")).toBe("150.75");
    expect(minorUnitsToDecimal(5, "USD")).toBe("0.05");
    expect(minorUnitsToDecimal(1_200, "JPY")).toBe("1200");
    expect(minorUnitsToDecimal(1_234_567, "BHD")).toBe("1234.567");
  });
});

describe("buildTransactionsCsv", () => {
  test("writes the import template's columns first, so the file reads back", () => {
    const csv = buildTransactionsCsv([
      row({}),
      row({
        kind: TransactionKind.CREDIT_CARD_PURCHASE,
        name: "Flights",
        walletName: null,
        creditCardName: "Visa",
        status: TransactionStatus.WAITING_PAYMENT,
      }),
    ]);
    const parsed = readImportCsv(csv);

    expect("rows" in parsed).toBe(true);
    if (!("rows" in parsed)) return;
    expect(parsed.rows).toEqual([
      {
        description: "Groceries",
        amount: "150.75",
        type: "expense",
        date: "2026-12-01",
        category: "Food",
        account: "Checking",
      },
      {
        description: "Flights",
        amount: "150.75",
        type: "expense",
        date: "2026-12-01",
        category: "Food",
        account: "Visa",
      },
    ]);
    expect(csv.split("\n")[2]).toEndWith(",waiting_payment,BRL,");
  });

  test("quotes what needs quoting and defuses spreadsheet formulas", () => {
    const csv = buildTransactionsCsv([
      row({ name: '=HYPERLINK("x")', notes: "line one\nline, two" }),
    ]);

    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain(`"line one\nline, two"`);
  });

  test("names a transfer leg by its own kind", () => {
    const csv = buildTransactionsCsv([
      row({ kind: TransactionKind.TRANSFER_OUT, categoryName: null }),
    ]);

    expect(csv.split("\n")[1]).toBe(
      "Groceries,150.75,transfer_out,2026-12-01,,Checking,paid,BRL,",
    );
  });
});
