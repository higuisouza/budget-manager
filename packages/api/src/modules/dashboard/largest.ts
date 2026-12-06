import { TransactionStatus } from "@budget-manager/schemas";

const CANCELLED: string = TransactionStatus.CANCELLED;

export type LargestExpenseSource = {
  status: string;
  walletCurrencyCode: string;
};

export function pickLargestExpenses<T extends LargestExpenseSource>(
  rows: T[],
  perCurrency: number,
): Omit<T, "status">[] {
  const counts = new Map<string, number>();
  const picked: Omit<T, "status">[] = [];

  for (const row of rows) {
    if (row.status === CANCELLED) continue;

    const count = counts.get(row.walletCurrencyCode) ?? 0;

    if (count >= perCurrency) continue;

    counts.set(row.walletCurrencyCode, count + 1);
    const { status: _status, ...rest } = row;
    picked.push(rest);
  }

  return picked;
}
