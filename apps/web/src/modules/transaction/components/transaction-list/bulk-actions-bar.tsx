import { TRANSACTION_CATEGORY_NONE } from "@budget-manager/client";
import {
  useCategoryOptionsQuery,
  useDeleteTransactionsMutation,
  useEnumLabels,
  useMarkTransactionsPaidMutation,
  useSetTransactionsCategoryMutation,
} from "@budget-manager/client/react";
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
import { toast } from "sonner";

import {
  CategoryItemLabel,
  CategoryLabel,
  type CategoryItem,
} from "@/modules/category/components/category-dot";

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
  const [pending, setPending] = useState<Pending>(null);
  const [categoryId, setCategoryId] = useState<string>(TRANSACTION_CATEGORY_NONE);
  const markPaid = useMarkTransactionsPaidMutation();
  const remove = useDeleteTransactionsMutation();
  const categorize = useSetTransactionsCategoryMutation();
  const { data: categories } = useCategoryOptionsQuery();

  const ids = [...selectedIds];
  const count = ids.length;
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));

  const categoryItems: CategoryItem[] = [
    {
      label: t("category.uncategorized"),
      value: TRANSACTION_CATEGORY_NONE,
      color: null,
    },
    ...(categories ?? []).map((category) => ({
      label: `${category.name} (${labels.categoryType(category.type)})`,
      value: category.id,
      color: category.color,
    })),
  ];

  return (
    <div
      role="toolbar"
      aria-label={t("transaction.bulk.toolbar")}
      className="sticky top-2 z-10 mb-3 flex flex-wrap items-center gap-2 rounded-xl border bg-card p-2"
    >
      <span className="px-2 text-sm font-semibold" aria-live="polite">
        {t("transaction.bulk.count", { count })}
      </span>
      <Button
        size="sm"
        variant="ghost"
        onClick={allSelected ? onClear : onSelectAll}
      >
        {allSelected ? t("transaction.bulk.clear") : t("transaction.bulk.selectAll")}
      </Button>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={count === 0 || markPaid.isPending}
          onClick={() =>
            markPaid.mutate({ ids }, { onSuccess: onClear })
          }
        >
          {t("transaction.action.markAsPaid")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={count === 0}
          onClick={() => setPending("category")}
        >
          {t("transaction.bulk.setCategory")}
        </Button>
        <Button
          size="sm"
          variant="destructive"
          disabled={count === 0}
          onClick={() => setPending("delete")}
        >
          {t("common.delete")}
        </Button>
        <Button size="sm" variant="secondary" onClick={onDone}>
          {t("common.done")}
        </Button>
      </div>

      <AlertDialog
        open={pending === "delete"}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("transaction.bulk.deleteTitle", { count })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("transaction.bulk.deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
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
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={pending === "category"}
        onOpenChange={(open) => !open && setPending(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("transaction.bulk.setCategory")}</DialogTitle>
            <DialogDescription>
              {t("transaction.bulk.categoryDescription", { count })}
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="bulk-category">{t("common.category")}</FieldLabel>
            <Select
              items={categoryItems}
              id="bulk-category"
              value={categoryId}
              onValueChange={(value) => setCategoryId(value as string)}
            >
              <SelectTrigger>
                <SelectValue>
                  {(selected: string) => (
                    <CategoryItemLabel items={categoryItems} value={selected} />
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categoryItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    <CategoryLabel color={item.color} name={item.label} />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              {t("common.cancel")}
            </Button>
            <Button
              disabled={categorize.isPending}
              onClick={() =>
                categorize.mutate(
                  {
                    ids,
                    categoryId:
                      categoryId === TRANSACTION_CATEGORY_NONE ? null : categoryId,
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
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
