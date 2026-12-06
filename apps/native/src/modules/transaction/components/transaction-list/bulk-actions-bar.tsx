import { TRANSACTION_CATEGORY_NONE } from "@budget-manager/client";
import {
  useCategoryOptionsQuery,
  useDeleteTransactionsMutation,
  useEnumLabels,
  useMarkTransactionsPaidMutation,
  useSetTransactionsCategoryMutation,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Field } from "@/components/ui/field";
import { FormSheet } from "@/components/ui/form-sheet";
import { Select, type SelectItem } from "@/components/ui/select";
import { Surface } from "@/components/ui/surface";
import { Text } from "@/components/ui/text";
import { toast } from "@/lib/toast";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

type Pending = "delete" | "category" | null;

export function BulkActionsBar({
  selectedIds,
  pageIds,
  onSelectAll,
  onClear,
  onDone,
}: {
  selectedIds: ReadonlySet<string>;
  pageIds: string[];
  onSelectAll: () => void;
  onClear: () => void;
  onDone: () => void;
}) {
  const t = useTranslate();
  const labels = useEnumLabels();
  const colors = useColors();
  const [pending, setPending] = useState<Pending>(null);
  const [categoryId, setCategoryId] = useState<string>(TRANSACTION_CATEGORY_NONE);
  const markPaid = useMarkTransactionsPaidMutation();
  const remove = useDeleteTransactionsMutation();
  const categorize = useSetTransactionsCategoryMutation();
  const { data: categories } = useCategoryOptionsQuery();

  const ids = [...selectedIds];
  const count = ids.length;
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));

  const categoryItems: SelectItem[] = [
    {
      label: t("category.uncategorized"),
      value: TRANSACTION_CATEGORY_NONE,
      color: null,
    },
    ...(categories ?? []).map((category) => ({
      label: `${category.name} (${labels.categoryType(category.type)})`,
      value: category.id,
      color: colors.category[category.color],
    })),
  ];

  return (
    <Surface
      accessibilityRole="toolbar"
      accessibilityLabel={t("transaction.bulk.toolbar")}
      style={{ padding: SPACING.md, gap: SPACING.md }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: SPACING.sm,
        }}
      >
        <Text variant="bodySemibold" accessibilityLiveRegion="polite">
          {t("transaction.bulk.count", { count })}
        </Text>
        <Button
          variant="ghost"
          size="sm"
          label={
            allSelected ? t("transaction.bulk.clear") : t("transaction.bulk.selectAll")
          }
          onPress={allSelected ? onClear : onSelectAll}
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        <Button
          variant="outline"
          size="sm"
          label={t("transaction.action.markAsPaid")}
          disabled={count === 0 || markPaid.isPending}
          onPress={() => markPaid.mutate({ ids }, { onSuccess: onClear })}
        />
        <Button
          variant="outline"
          size="sm"
          label={t("transaction.bulk.setCategory")}
          disabled={count === 0}
          onPress={() => setPending("category")}
        />
        <Button
          variant="destructive"
          size="sm"
          label={t("common.delete")}
          disabled={count === 0}
          onPress={() => setPending("delete")}
        />
        <Button
          variant="secondary"
          size="sm"
          label={t("common.done")}
          onPress={onDone}
        />
      </View>

      <ConfirmSheet
        open={pending === "delete"}
        onOpenChange={(open) => !open && setPending(null)}
        title={t("transaction.bulk.deleteTitle", { count })}
        description={t("transaction.bulk.deleteDescription")}
        confirmLabel={t("common.delete")}
        isPending={remove.isPending}
        onConfirm={() =>
          remove.mutate(
            { ids },
            {
              onSuccess: () => {
                setPending(null);
                onClear();
              },
            },
          )
        }
      />

      <FormSheet
        open={pending === "category"}
        onOpenChange={(open) => !open && setPending(null)}
        title={t("transaction.bulk.setCategory")}
        description={t("transaction.bulk.categoryDescription", { count })}
        submitLabel={t("common.save")}
        isSubmitting={categorize.isPending}
        onSubmit={() =>
          categorize.mutate(
            {
              ids,
              categoryId: categoryId === TRANSACTION_CATEGORY_NONE ? null : categoryId,
            },
            {
              onSuccess: (result) => {
                toast.success(
                  result.skipped > 0
                    ? t("transaction.bulk.toast.categorizedSkipped", {
                        count: result.count,
                        skipped: result.skipped,
                      })
                    : t("transaction.bulk.toast.categorized", {
                        count: result.count,
                      }),
                );
                setPending(null);
                onClear();
              },
            },
          )
        }
      >
        <Field label={t("common.category")}>
          <Select
            items={categoryItems}
            value={categoryId}
            label={t("common.category")}
            onValueChange={setCategoryId}
          />
        </Field>
      </FormSheet>
    </Surface>
  );
}
