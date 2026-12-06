import { useCategoryHistoryQuery } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";

export const SUGGESTION_MONTHS = 3;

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
    <div className="flex flex-row flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <span>
        {t("budget.suggestion.average", {
          months: SUGGESTION_MONTHS,
          amount: formatMinorUnits(average, currencyCode),
        })}
      </span>
      {average !== amountCents && (
        <Button type="button" size="xs" variant="secondary" onClick={() => onUse(average)}>
          {t("budget.suggestion.use")}
        </Button>
      )}
    </div>
  );
}
