import type { CategoryRow } from "@budget-manager/client";
import {
  useCategoryOptionsQuery,
  useMergeCategoryMutation,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@budget-manager/ui/components/dialog";
import { Field, FieldLabel } from "@budget-manager/ui/components/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@budget-manager/ui/components/select";
import { useState } from "react";

import { CategoryItemLabel, CategoryLabel, type CategoryItem } from "./category-dot";

export function MergeCategoryDialog({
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

  const items: CategoryItem[] = (options ?? [])
    .filter((option) => option.id !== category.id)
    .map((option) => ({ label: option.name, value: option.id, color: option.color }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("category.merge.title", { name: category.name })}</DialogTitle>
          <DialogDescription>
            {t("category.merge.description", { name: category.name })}
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("category.merge.empty")}</p>
        ) : (
          <Field>
            <FieldLabel htmlFor="merge-target">{t("category.merge.target")}</FieldLabel>
            <Select
              items={items}
              id="merge-target"
              value={targetId}
              onValueChange={(value) => setTargetId(value as string)}
            >
              <SelectTrigger>
                <SelectValue placeholder={t("category.merge.selectTarget")}>
                  {(selected: string) =>
                    selected ? (
                      <CategoryItemLabel items={items} value={selected} />
                    ) : (
                      t("category.merge.selectTarget")
                    )
                  }
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    <CategoryLabel color={item.color} name={item.label} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            disabled={!targetId || mutation.isPending}
            onClick={() =>
              mutation.mutate(
                { sourceId: category.id, targetId },
                { onSuccess: () => onOpenChange(false) },
              )
            }
          >
            {mutation.isPending ? t("category.merge.submitting") : t("category.merge.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
