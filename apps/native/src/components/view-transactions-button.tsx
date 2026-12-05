import type { TransactionSearch } from "@budget-manager/client";
import { useTranslate } from "@budget-manager/i18n/react";
import { useRouter } from "expo-router";
import { InteractionManager } from "react-native";

import { Button } from "@/components/ui/button";

export function ViewTransactionsButton({
  search,
  onNavigate,
}: {
  search: TransactionSearch;
  onNavigate: () => void;
}) {
  const t = useTranslate();
  const router = useRouter();

  return (
    <Button
      variant="outline"
      label={t("transaction.viewAll")}
      onPress={() => {
        onNavigate();
        void InteractionManager.runAfterInteractions(() =>
          router.navigate({
            pathname: "/transaction",
            params: { ...search, link: String(Date.now()) },
          }),
        );
      }}
    />
  );
}
