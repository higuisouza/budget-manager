import type { WalletRow } from "@budget-manager/client";
import { useWalletsQuery } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { CreateWalletSheet } from "@/modules/wallet/components/create-wallet-sheet";
import { EditWalletSheet } from "@/modules/wallet/components/edit-wallet-sheet";
import { WalletRows } from "@/modules/wallet/components/wallet-list/wallet-rows";

import { OnboardingListStep } from "./onboarding-list-step";

export function OnboardingWalletsStep() {
  const t = useTranslate();
  const walletsQuery = useWalletsQuery();
  const wallets = walletsQuery.data?.rows ?? [];
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<WalletRow | null>(null);

  return (
    <>
      <OnboardingListStep
        isPending={walletsQuery.isPending}
        isEmpty={wallets.length === 0}
        emptyLabel={t("onboarding.wallets.empty")}
        loadingLabel={t("wallet.loading")}
        createLabel={t("wallet.create.trigger")}
        onCreate={() => setCreating(true)}
      >
        <WalletRows wallets={wallets} onSelect={setSelected} />
      </OnboardingListStep>

      <CreateWalletSheet open={creating} onOpenChange={setCreating} />
      {selected && (
        <EditWalletSheet
          key={selected.id}
          wallet={selected}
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
