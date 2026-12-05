import {
  duplicateDraft,
  type TransactionRow,
} from "@budget-manager/client";
import { useTransferQuery } from "@budget-manager/client/react";

import { CreateCardPurchaseDialog } from "./create-card-purchase-dialog";
import { CreateTransactionDialog } from "./create-transaction-dialog";
import { CreateTransferDialog } from "./create-transfer-dialog";

/**
 * The create dialog of the row's own shape, filled in from it. A transfer has to
 * fetch its other leg first, which is why this is a component rather than a call.
 */
export function DuplicateTransactionDialog({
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
        <CreateTransactionDialog
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
    case "cardPurchase":
      return (
        <CreateCardPurchaseDialog
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
    case "transfer":
      return (
        <CreateTransferDialog
          open
          onOpenChange={onOpenChange}
          defaults={draft.defaults}
        />
      );
  }
}
