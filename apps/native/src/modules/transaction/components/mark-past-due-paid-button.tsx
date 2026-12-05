import {
  pastDuePendingIds,
  todayAsDateString,
  type TransactionRow,
} from "@budget-manager/client";
import { useMarkTransactionsPaidMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";

export function MarkPastDuePaidButton({ rows }: { rows: TransactionRow[] }) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const mutation = useMarkTransactionsPaidMutation();
  const ids = pastDuePendingIds(rows, todayAsDateString());

  if (ids.length === 0) return null;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        label={t("transaction.bulkPaid.trigger", { count: ids.length })}
        onPress={() => setOpen(true)}
      />
      <ConfirmSheet
        open={open}
        onOpenChange={setOpen}
        title={t("transaction.bulkPaid.title")}
        description={t("transaction.bulkPaid.description", {
          count: ids.length,
        })}
        confirmLabel={t("transaction.bulkPaid.confirm")}
        pendingLabel={t("transaction.bulkPaid.confirm")}
        confirmVariant="default"
        isPending={mutation.isPending}
        onConfirm={() =>
          mutation.mutate({ ids }, { onSuccess: () => setOpen(false) })
        }
      />
    </>
  );
}
