import { useCategoryHistoryQuery } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { SPACING } from "@/theme/tokens";

const SUGGESTION_MONTHS = 3;

export function LimitSuggestion({
  categoryId,
  currencyCode,
  amountCents,
  onUse,
}: {
  categoryId: string;
  currencyCode: string;
  amountCents: number;
  onUse: (amountCents: number) => void;
}) {
  const t = useTranslate();
  const { data } = useCategoryHistoryQuery(categoryId || null, SUGGESTION_MONTHS);
  const average = data?.currencies.find(
    (currency) => currency.currencyCode === currencyCode,
  )?.averageCents;

  if (!average) return null;

  return (
    <View style={{ gap: SPACING.xs, marginTop: SPACING.xs, alignItems: "flex-start" }}>
      <Text tone="muted">
        {t("budget.suggestion.average", {
          months: SUGGESTION_MONTHS,
          amount: formatMinorUnits(average, currencyCode),
        })}
      </Text>
      {average !== amountCents && (
        <Button
          size="xs"
          variant="secondary"
          label={t("budget.suggestion.use")}
          onPress={() => onUse(average)}
        />
      )}
    </View>
  );
}
