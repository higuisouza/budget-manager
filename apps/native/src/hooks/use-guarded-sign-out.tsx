import { useOutbox } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { useState } from "react";

import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { useSignOut } from "@/hooks/use-sign-out";

export function useGuardedSignOut() {
  const t = useTranslate();
  const signOut = useSignOut();
  const { entries } = useOutbox();
  const [confirming, setConfirming] = useState(false);

  function request() {
    if (entries.length > 0) {
      setConfirming(true);
    } else {
      signOut();
    }
  }

  const sheet = (
    <ConfirmSheet
      open={confirming}
      onOpenChange={setConfirming}
      title={t("offline.signOut.title")}
      description={t("offline.signOut.description", { count: entries.length })}
      confirmLabel={t("nav.signOut")}
      onConfirm={() => {
        setConfirming(false);
        signOut();
      }}
    />
  );

  return { request, sheet };
}
