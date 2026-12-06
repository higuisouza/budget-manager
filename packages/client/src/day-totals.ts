import { periodRole, TransactionStatus } from "@budget-manager/schemas";

export type DayTotal = { currencyCode: string; netCents: number };

type DayRow = {
  kind: string;
  status: string;
  amountCents: number;
  walletCurrencyCode: string | null;
};

const CANCELLED: string = TransactionStatus.CANCELLED;

export function dayTotals(rows: readonly DayRow[], fallbackCurrency = "BRL"): DayTotal[] {
  const totals = new Map<string, number>();

  for (const row of rows) {
    const role = periodRole(row.kind);

    if (!role || row.status === CANCELLED) continue;

    const currencyCode = row.walletCurrencyCode ?? fallbackCurrency;
    const signed = role === "income" ? row.amountCents : -row.amountCents;

    totals.set(currencyCode, (totals.get(currencyCode) ?? 0) + signed);
  }

  return [...totals.entries()]
    .map(([currencyCode, netCents]) => ({ currencyCode, netCents }))
    .sort((a, b) => a.currencyCode.localeCompare(b.currencyCode));
}
