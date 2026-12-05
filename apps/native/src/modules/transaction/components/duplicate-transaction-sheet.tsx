import {
  duplicateDraft,
  type TransactionRow,
} from "@budget-manager/client";
import { useTransferQuery } from "@budget-manager/client/react";

import { CreateCardPurchaseSheet } from "@/modules/transaction/components/create-card-purchase-sheet";
import { CreateTransactionSheet } from "@/modules/transaction/components/create-transaction-sheet";
import { CreateTransferSheet } from "@/modules/transaction/components/create-transfer-sheet";

/**
 * The create sheet of the row's own shape, filled in from it. A transfer has to
 * fetch its other leg first, which is why this is a component rather than a call.
 */
export function DuplicateTransactionSheet({
  transaction,
  onOpenChange,
}: {
  transaction: TransactionRow;
  onOpenChange: (open: boolean) => void;
}) {
  const transfer = useTransferQuery(transaction.transferGroupId ?? "", {
    enabled: transaction.transferGroupId !== null,
  });
  const draft = duplicateDraft(transaction, transfer.data);

  if (!draft) return null;

  switch (draft.shape) {
    case "transaction":
      return (
        <CreateTransactionSheet
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
    case "cardPurchase":
      return (
        <CreateCardPurchaseSheet
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
    case "transfer":
      return (
        <CreateTransferSheet
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
  }
}
