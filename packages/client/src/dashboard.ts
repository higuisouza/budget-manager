import type { BudgetStatus, CategoryColor } from "@budget-manager/schemas";

export type MonthPoint = {
  month: string;
  incomeCents: number;
  expenseCents: number;
  netCents: number;
};

export type CategorySpend = {
  categoryId: string | null;
  name: string;
  color: CategoryColor | null;
  amountCents: number;
};

export type WalletSlice = {
  id: string;
  name: string;
  balanceCents: number;
  projectedBalanceCents: number;
};

export type CardSlice = {
  id: string;
  name: string;
  limitCents: number;
  outstandingCents: number;
  availableCents: number;
};

export type BudgetProgress = {
  periodId: string;
  budgetId: string | null;
  categoryId: string;
  categoryName: string;
  categoryColor: CategoryColor;
  currencyCode: string;
  periodMonth: string;
  limitCents: number;
  spentCents: number;
  projectedSpentCents: number;
  remainingCents: number;
  usedRatio: number;
  status: BudgetStatus;
  isOverride: boolean;
};

export type BudgetTotals = {
  currencyCode: string;
  budgetCount: number;
  limitCents: number;
  spentCents: number;
  projectedSpentCents: number;
  remainingCents: number;
  exceededCount: number;
};

export type CurrencySummary = {
  currencyCode: string;
  budgets: BudgetProgress[];
  budgetTotals: BudgetTotals | null;
  walletCount: number;
  balanceCents: number;
  projectedBalanceCents: number;
  cardCount: number;
  cardOutstandingCents: number;
  cardAvailableCents: number;
  netWorthCents: number;
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  topCategories: CategorySpend[];
  trend: MonthPoint[];
  wallets: WalletSlice[];
  cards: CardSlice[];
};

export type PendingItem = {
  id: string;
  name: string;
  kind: string;
  amountCents: number;
  occurrenceDate: string;
  walletName: string | null;
  creditCardName: string | null;
  walletCurrencyCode: string;
  categoryName: string | null;
  categoryColor: CategoryColor | null;
};

export type StatementDue = {
  id: string;
  creditCardId: string;
  creditCardName: string;
  currencyCode: string;
  periodStart: string;
  periodEnd: string;
  closeAt: string;
  dueAt: string;
  statementTotalCents: number;
  paidCents: number;
  remainingCents: number;
  status: string;
};

export function dashboardQueryInput(month?: string) {
  return month ? { month } : {};
}

export type MonthChange = {
  previousMonth: string;
  percent: number;
  favourable: boolean;
  label: string;
};

/**
 * How the last month of a trend moved against the one before it, for one figure.
 * Spending going up is the unfavourable direction; for income and net it is down.
 * A previous month of zero has no percentage to speak of, so it yields nothing.
 */
export function monthChange(
  trend: MonthPoint[],
  key: "incomeCents" | "expenseCents" | "netCents",
): MonthChange | null {
  const current = trend.at(-1);
  const previous = trend.at(-2);

  if (!current || !previous || previous[key] === 0) return null;

  const percent = Math.round(
    ((current[key] - previous[key]) / Math.abs(previous[key])) * 100,
  );
  const sign = percent > 0 ? "+" : percent < 0 ? "−" : "";

  return {
    previousMonth: previous.month,
    percent,
    favourable: key === "expenseCents" ? percent <= 0 : percent >= 0,
    label: `${sign}${Math.abs(percent)}%`,
  };
}
