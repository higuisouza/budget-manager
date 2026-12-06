import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@budget-manager/ui/components/alert-dialog";
import { Button } from "@budget-manager/ui/components/button";
import type { RecurringRow, TransactionRow } from "@budget-manager/client";
import {
  useDeleteRecurringMutation,
  useDeleteTransactionMutation,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";

export type SeriesScope = "one" | "series";

export function EditScopeDialog({
  transaction,
  onPick,
  onOpenChange,
}: {
  transaction: TransactionRow;
  onPick: (scope: SeriesScope) => void;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslate();

  return (
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("transaction.scope.editTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("transaction.scope.editDescription", { name: transaction.name })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <Button onClick={() => onPick("series")}>
            {t("transaction.scope.wholeSeries")}
          </Button>
          <Button variant="outline" onClick={() => onPick("one")}>
            {t("transaction.scope.onlyThis")}
          </Button>
          <AlertDialogCancel variant="ghost">
            {t("common.cancel")}
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function DeleteScopeDialog({
  transaction,
  series,
  onOpenChange,
}: {
  transaction: TransactionRow;
  series: RecurringRow;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslate();
  const deleteOne = useDeleteTransactionMutation();
  const deleteSeries = useDeleteRecurringMutation();
  const isPending = deleteOne.isPending || deleteSeries.isPending;
  const close = () => onOpenChange(false);

  return (
    <AlertDialog open onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t("transaction.delete.title", { name: transaction.name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t("transaction.scope.deleteDescription")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              deleteOne.mutate({ id: transaction.id }, { onSuccess: close })
            }
          >
            {deleteOne.isPending
              ? t("common.deleting")
              : t("transaction.scope.onlyThis")}
          </Button>
          <Button
            variant="destructive"
            disabled={isPending}
            onClick={() =>
              deleteSeries.mutate({ id: series.id }, { onSuccess: close })
            }
          >
            {deleteSeries.isPending
              ? t("common.deleting")
              : t("recurring.delete.submit")}
          </Button>
          <AlertDialogCancel variant="ghost">
            {t("common.cancel")}
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
