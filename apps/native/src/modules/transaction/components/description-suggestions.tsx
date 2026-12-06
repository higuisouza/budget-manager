import {
  useDebouncedValue,
  useTransactionSuggestionsQuery,
  type SuggestableKind,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { SPACING } from "@/theme/tokens";

export type DescriptionSuggestion = {
  name: string;
  categoryId: string | null;
  amountCents: number;
};

export function DescriptionSuggestions({
  kind,
  value,
  onPick,
}: {
  kind: SuggestableKind;
  value: string;
  onPick: (suggestion: DescriptionSuggestion) => void;
}) {
  const t = useTranslate();
  const term = useDebouncedValue(value);
  const { data } = useTransactionSuggestionsQuery(kind, term);
  const typed = value.trim().toLocaleLowerCase();

  const suggestions = (data ?? []).filter(
    (suggestion) => suggestion.name.toLocaleLowerCase() !== typed,
  );

  if (typed.length === 0 || suggestions.length === 0) return null;

  return (
    <View
      accessibilityLabel={t("transaction.suggestions.label")}
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: SPACING.xs,
        marginTop: SPACING.xs,
      }}
    >
      {suggestions.slice(0, 3).map((suggestion) => (
        <Button
          key={suggestion.name}
          size="xs"
          variant="secondary"
          label={suggestion.name}
          onPress={() => onPick(suggestion)}
        />
      ))}
    </View>
  );
}
