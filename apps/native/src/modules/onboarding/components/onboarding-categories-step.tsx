import type { CategoryRow } from "@budget-manager/client";
import { useCategoriesQuery } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { CategoryRows } from "@/modules/category/components/category-list/category-rows";
import { CreateCategorySheet } from "@/modules/category/components/create-category-sheet";
import { EditCategorySheet } from "@/modules/category/components/edit-category-sheet";

import { OnboardingListStep } from "./onboarding-list-step";

export function OnboardingCategoriesStep() {
  const t = useTranslate();
  const categoriesQuery = useCategoriesQuery();
  const categories = categoriesQuery.data?.rows ?? [];
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<CategoryRow | null>(null);

  return (
    <>
      <OnboardingListStep
        isPending={categoriesQuery.isPending}
        isEmpty={categories.length === 0}
        emptyLabel={t("onboarding.categories.empty")}
        loadingLabel={t("category.loading")}
        createLabel={t("category.create.trigger")}
        onCreate={() => setCreating(true)}
      >
        <CategoryRows categories={categories} onSelect={setSelected} />
      </OnboardingListStep>

      <CreateCategorySheet open={creating} onOpenChange={setCreating} />
      {selected && (
        <EditCategorySheet
          key={selected.id}
          category={selected}
          open
          onOpenChange={(open) => {
            if (!open) {
              setSelected(null);
            }
          }}
        />
      )}
    </>
  );
}
