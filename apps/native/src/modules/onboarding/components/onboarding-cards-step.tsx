import type { CreditCardRow } from "@budget-manager/client";
import { useCreditCardsQuery } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { CreateCreditCardSheet } from "@/modules/credit-card/components/create-credit-card-sheet";
import { CreditCardRows } from "@/modules/credit-card/components/credit-card-list/credit-card-rows";
import { EditCreditCardSheet } from "@/modules/credit-card/components/edit-credit-card-sheet";

import { OnboardingListStep } from "./onboarding-list-step";

export function OnboardingCardsStep() {
  const t = useTranslate();
  const cardsQuery = useCreditCardsQuery();
  const cards = cardsQuery.data?.rows ?? [];
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<CreditCardRow | null>(null);

  return (
    <>
      <OnboardingListStep
        isPending={cardsQuery.isPending}
        isEmpty={cards.length === 0}
        emptyLabel={t("onboarding.cards.empty")}
        loadingLabel={t("creditCard.loading")}
        createLabel={t("creditCard.create.trigger")}
        onCreate={() => setCreating(true)}
      >
        <CreditCardRows cards={cards} onSelect={setSelected} />
      </OnboardingListStep>

      <CreateCreditCardSheet open={creating} onOpenChange={setCreating} />
      {selected && (
        <EditCreditCardSheet
          key={selected.id}
          card={selected}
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
