import type { RecurringRow, TransactionRow } from "@budget-manager/client";
import {
  useDeleteRecurringMutation,
  useDeleteTransactionMutation,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { SPACING } from "@/theme/tokens";

export type SeriesScope = "one" | "series";

export function EditScopeSheet({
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
    <Sheet
      open
      onClose={() => onOpenChange(false)}
      title={t("transaction.scope.editTitle")}
    >
      <Text tone="muted">
        {t("transaction.scope.editDescription", { name: transaction.name })}
      </Text>
      <View style={{ gap: SPACING.sm }}>
        <Button
          label={t("transaction.scope.wholeSeries")}
          onPress={() => onPick("series")}
        />
        <Button
          variant="outline"
          label={t("transaction.scope.onlyThis")}
          onPress={() => onPick("one")}
        />
        <Button
          variant="ghost"
          label={t("common.cancel")}
          onPress={() => onOpenChange(false)}
        />
      </View>
    </Sheet>
  );
}

export function DeleteScopeSheet({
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
    <Sheet
      open
      onClose={close}
      title={t("transaction.delete.title", { name: transaction.name })}
    >
      <Text tone="muted">{t("transaction.scope.deleteDescription")}</Text>
      <View style={{ gap: SPACING.sm }}>
        <Button
          variant="destructive"
          label={
            deleteOne.isPending
              ? t("common.deleting")
              : t("transaction.scope.onlyThis")
          }
          loading={deleteOne.isPending}
          disabled={isPending}
          onPress={() =>
            deleteOne.mutate({ id: transaction.id }, { onSuccess: close })
          }
        />
        <Button
          variant="destructive"
          label={
            deleteSeries.isPending
              ? t("common.deleting")
              : t("recurring.delete.submit")
          }
          loading={deleteSeries.isPending}
          disabled={isPending}
          onPress={() =>
            deleteSeries.mutate({ id: series.id }, { onSuccess: close })
          }
        />
        <Button variant="ghost" label={t("common.cancel")} onPress={close} />
      </View>
    </Sheet>
  );
}
