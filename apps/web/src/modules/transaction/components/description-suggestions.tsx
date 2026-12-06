import {
  useDebouncedValue,
  useTransactionSuggestionsQuery,
  type SuggestableKind,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";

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
    <div
      role="group"
      aria-label={t("transaction.suggestions.label")}
      className="flex flex-row flex-wrap gap-1.5"
    >
      {suggestions.slice(0, 3).map((suggestion) => (
        <Button
          key={suggestion.name}
          type="button"
          size="xs"
          variant="secondary"
          className="max-w-full truncate"
          onClick={() => onPick(suggestion)}
        >
          {suggestion.name}
        </Button>
      ))}
    </div>
  );
}
