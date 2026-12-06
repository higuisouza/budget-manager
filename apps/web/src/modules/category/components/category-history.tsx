import { currentMonth, shiftMonth } from "@budget-manager/client";
import { useCategoryHistoryQuery } from "@budget-manager/client/react";
import type { CategoryColor } from "@budget-manager/schemas";
import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";

import { categoryColorVar } from "../colors";

export const HISTORY_MONTHS = 6;

export function CategoryHistory({
  categoryId,
  color,
}: {
  categoryId: string;
  color: CategoryColor;
}) {
  const { t, formatMonthString } = useI18n();
  const { data } = useCategoryHistoryQuery(
    categoryId,
    HISTORY_MONTHS,
    shiftMonth(currentMonth(), 1),
  );

  if (!data) return null;

  return (
    <section aria-label={t("category.history.title", { months: HISTORY_MONTHS })}>
      <p className="text-xs font-semibold tracking-[0.02em] uppercase text-muted-foreground">
        {t("category.history.title", { months: HISTORY_MONTHS })}
      </p>
      {data.currencies.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {t("category.history.empty")}
        </p>
      ) : (
        data.currencies.map((currency) => {
          const max = Math.max(...currency.totals, 1);

          return (
            <div key={currency.currencyCode} className="mt-3">
              <p className="text-sm text-muted-foreground">
                {t("category.history.average", {
                  amount: formatMinorUnits(currency.averageCents, currency.currencyCode),
                })}
              </p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {data.months.map((month, index) => {
                  const total = currency.totals[index] ?? 0;

                  return (
                    <li
                      key={month}
                      data-history-month={month}
                      className="grid grid-cols-[3rem_1fr_auto] items-center gap-3 text-sm"
                    >
                      <span className="text-muted-foreground">
                        {formatMonthString(month, "monthShort")}
                      </span>
                      <span className="h-2 overflow-hidden rounded-full bg-[var(--chart-track)]">
                        <span
                          aria-hidden
                          className="block h-full rounded-full"
                          style={{
                            width: `${Math.round((total / max) * 100)}%`,
                            backgroundColor: categoryColorVar(color),
                          }}
                        />
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatMinorUnits(total, currency.currencyCode)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })
      )}
    </section>
  );
}
