import { minorUnitDigits } from "@budget-manager/money";
import { TransactionKind } from "@budget-manager/schemas";

import { IMPORT_CSV_COLUMNS } from "./transaction-import";
import type { TransactionRow } from "./transaction";

/**
 * The import template's six columns first, in its own stable English vocabulary,
 * so an export of income, expenses and card purchases imports straight back. The
 * columns after them carry what the template has no field for.
 */
export const EXPORT_CSV_COLUMNS = [
  ...IMPORT_CSV_COLUMNS,
  "status",
  "currency",
  "notes",
] as const;

const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** A major-unit decimal with a dot, the shape `parseAmountToMinorUnits` reads back. */
export function minorUnitsToDecimal(cents: number, currencyCode: string) {
  const digits = minorUnitDigits(currencyCode);
  const sign = cents < 0 ? "-" : "";
  const absolute = Math.abs(cents);

  if (digits === 0) return `${sign}${absolute}`;

  const scale = 10 ** digits;
  const fraction = `${absolute % scale}`.padStart(digits, "0");

  return `${sign}${Math.floor(absolute / scale)}.${fraction}`;
}

/**
 * RFC-4180 quoting, plus a leading apostrophe on free text a spreadsheet would
 * otherwise run as a formula — the file is opened by Excel far more often than it
 * is re-imported.
 */
function cell(value: string, { text = false } = {}) {
  const safe = text && FORMULA_PREFIX.test(value) ? `'${value}` : value;

  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function typeOf(kind: TransactionKind) {
  if (kind === TransactionKind.INCOME) return "income";
  if (
    kind === TransactionKind.EXPENSE ||
    kind === TransactionKind.CREDIT_CARD_PURCHASE
  ) {
    return "expense";
  }

  return kind;
}

export function buildTransactionsCsv(rows: TransactionRow[]): string {
  const lines = rows.map((row) => {
    const currency = row.walletCurrencyCode ?? "";

    return [
      cell(row.name, { text: true }),
      cell(minorUnitsToDecimal(row.amountCents, currency)),
      cell(typeOf(row.kind)),
      cell(row.occurrenceDate),
      cell(row.categoryName ?? "", { text: true }),
      cell(row.walletName ?? row.creditCardName ?? "", { text: true }),
      cell(row.status),
      cell(currency),
      cell(row.notes ?? "", { text: true }),
    ].join(",");
  });

  return [EXPORT_CSV_COLUMNS.join(","), ...lines, ""].join("\n");
}
