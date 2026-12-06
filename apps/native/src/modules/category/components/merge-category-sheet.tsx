import type { CategoryRow } from "@budget-manager/client";
import {
  useCategoryOptionsQuery,
  useMergeCategoryMutation,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { Field } from "@/components/ui/field";
import { FormSheet } from "@/components/ui/form-sheet";
import { Select } from "@/components/ui/select";
import { Text } from "@/components/ui/text";

import { useCategoryItems } from "./category-items";

export function MergeCategorySheet({
  category,
  open,
  onOpenChange,
}: {
  category: CategoryRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslate();
  const [targetId, setTargetId] = useState("");
  const { data: options } = useCategoryOptionsQuery(category.type);
  const mutation = useMergeCategoryMutation();
  const items = useCategoryItems(
    (options ?? []).filter((option) => option.id !== category.id),
  ).slice(1);

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("category.merge.title", { name: category.name })}
      description={t("category.merge.description", { name: category.name })}
      submitLabel={t("category.merge.submit")}
      submittingLabel={t("category.merge.submitting")}
      isSubmitting={mutation.isPending}
      onSubmit={() => {
        if (!targetId) return;
        mutation.mutate(
          { sourceId: category.id, targetId },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
      {items.length === 0 ? (
        <Text tone="muted">{t("category.merge.empty")}</Text>
      ) : (
        <Field label={t("category.merge.target")}>
          <Select
            items={items}
            value={targetId}
            label={t("category.merge.target")}
            placeholder={t("category.merge.selectTarget")}
            onValueChange={setTargetId}
          />
        </Field>
      )}
    </FormSheet>
  );
}
