import { TransactionStatus } from "@budget-manager/schemas";

import type { MonthlyCategorySpendMovement } from "./progress";

const CANCELLED: string = TransactionStatus.CANCELLED;

export type CategoryHistoryCurrency = {
  currencyCode: string;
  totals: number[];
  averageCents: number;
};

export type CategoryHistory = {
  months: string[];
  currencies: CategoryHistoryCurrency[];
};

export function buildCategoryHistory(
  months: string[],
  categoryId: string,
  movements: MonthlyCategorySpendMovement[],
): CategoryHistory {
  const index = new Map(months.map((month, position) => [month, position]));
  const byCurrency = new Map<string, number[]>();

  for (const movement of movements) {
    const position = index.get(movement.month);

    if (
      position === undefined ||
      movement.categoryId !== categoryId ||
      movement.status === CANCELLED
    ) {
      continue;
    }

    const totals =
      byCurrency.get(movement.currencyCode) ?? months.map(() => 0);

    totals[position] = (totals[position] ?? 0) + movement.totalCents;
    byCurrency.set(movement.currencyCode, totals);
  }

  const currencies = [...byCurrency.entries()]
    .map(([currencyCode, totals]) => ({
      currencyCode,
      totals,
      averageCents:
        months.length === 0
          ? 0
          : Math.round(
              totals.reduce((sum, value) => sum + value, 0) / months.length,
            ),
    }))
    .sort((a, b) => a.currencyCode.localeCompare(b.currencyCode));

  return { months, currencies };
}
