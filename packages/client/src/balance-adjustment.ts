import { TransactionKind } from "@budget-manager/schemas";

export type BalanceAdjustment = {
  kind: typeof TransactionKind.INCOME | typeof TransactionKind.EXPENSE;
  amountCents: number;
};

export function balanceAdjustment(
  currentCents: number,
  actualCents: number,
): BalanceAdjustment | null {
  const difference = actualCents - currentCents;

  if (difference === 0) return null;

  return {
    kind: difference > 0 ? TransactionKind.INCOME : TransactionKind.EXPENSE,
    amountCents: Math.abs(difference),
  };
}
