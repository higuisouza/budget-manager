import {
  type CardPurchaseFormDto,
  TransactionKind,
  type TransactionFormDto,
  type TransferFormDto,
} from "@budget-manager/schemas";

import type { TransferLeg } from "./hooks/transaction";
import type { TransactionRow } from "./transaction";

export type DuplicateDraft =
  | { shape: "transaction"; defaults: Partial<TransactionFormDto> }
  | { shape: "cardPurchase"; defaults: Partial<CardPurchaseFormDto> }
  | { shape: "transfer"; defaults: Partial<TransferFormDto> };

/**
 * What "Duplicate" pre-fills from an existing row: everything that describes the
 * movement, and nothing that describes when it happened. The date and status are
 * left to the create form, so the copy defaults to today and paid like any new
 * record. A card payment has no duplicate, since it settles one statement.
 */
export function duplicateDraft(
  row: TransactionRow,
  transferLegs?: TransferLeg[],
): DuplicateDraft | null {
  const shared = {
    name: row.name,
    amountCents: row.amountCents,
    notes: row.notes,
  };

  if (row.transferGroupId) {
    if (!transferLegs) return null;
    const from = transferLegs.find(
      (leg) => leg.kind === TransactionKind.TRANSFER_OUT,
    );
    const to = transferLegs.find(
      (leg) => leg.kind === TransactionKind.TRANSFER_IN,
    );

    return {
      shape: "transfer",
      defaults: {
        ...shared,
        fromWalletId: from?.walletId ?? "",
        toWalletId: to?.walletId ?? "",
      },
    };
  }

  if (row.kind === TransactionKind.CREDIT_CARD_PURCHASE) {
    return {
      shape: "cardPurchase",
      defaults: {
        ...shared,
        creditCardId: row.creditCardId ?? "",
        categoryId: row.categoryId,
      },
    };
  }

  if (
    row.kind === TransactionKind.INCOME ||
    row.kind === TransactionKind.EXPENSE
  ) {
    return {
      shape: "transaction",
      defaults: {
        ...shared,
        kind: row.kind,
        walletId: row.walletId ?? "",
        categoryId: row.categoryId,
      },
    };
  }

  return null;
}

export function canDuplicate(row: TransactionRow) {
  return row.kind !== TransactionKind.CREDIT_CARD_PAYMENT;
}
