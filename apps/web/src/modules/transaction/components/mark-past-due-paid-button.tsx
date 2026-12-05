import {
  pastDuePendingIds,
  todayAsDateString,
  type TransactionRow,
} from "@budget-manager/client";
import { useMarkTransactionsPaidMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@budget-manager/ui/components/alert-dialog";
import { Button } from "@budget-manager/ui/components/button";
import { useState } from "react";

export function MarkPastDuePaidButton({ rows }: { rows: TransactionRow[] }) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const mutation = useMarkTransactionsPaidMutation();
  const ids = pastDuePendingIds(rows, todayAsDateString());

  if (ids.length === 0) return null;

  return (
    <div className="mb-3 flex justify-end">
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        {t("transaction.bulkPaid.trigger", { count: ids.length })}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("transaction.bulkPaid.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("transaction.bulkPaid.description", { count: ids.length })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutation.isPending}
              onClick={() =>
                mutation.mutate({ ids }, { onSuccess: () => setOpen(false) })
              }
            >
              {t("transaction.bulkPaid.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
