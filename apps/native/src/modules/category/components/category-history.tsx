import { currentMonth, shiftMonth } from "@budget-manager/client";
import { useCategoryHistoryQuery } from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import type { CategoryColor } from "@budget-manager/schemas";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { categoryColor } from "@/modules/category/colors";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

const HISTORY_MONTHS = 6;

export function CategoryHistory({
  categoryId,
  color,
}: {
  categoryId: string;
  color: CategoryColor;
}) {
  const { t, formatMonthString } = useI18n();
  const colors = useColors();
  const { data } = useCategoryHistoryQuery(
    categoryId,
    HISTORY_MONTHS,
    shiftMonth(currentMonth(), 1),
  );

  if (!data) return null;

  return (
    <View style={{ gap: SPACING.sm }}>
      <Text variant="eyebrow" tone="muted">
        {t("category.history.title", { months: HISTORY_MONTHS })}
      </Text>
      {data.currencies.length === 0 ? (
        <Text tone="muted">{t("category.history.empty")}</Text>
      ) : (
        data.currencies.map((currency) => {
          const max = Math.max(...currency.totals, 1);

          return (
            <View key={currency.currencyCode} style={{ gap: SPACING.xs }}>
              <Text variant="meta" tone="muted">
                {t("category.history.average", {
                  amount: formatMinorUnits(currency.averageCents, currency.currencyCode),
                })}
              </Text>
              {data.months.map((month, index) => {
                const total = currency.totals[index] ?? 0;

                return (
                  <View
                    key={month}
                    style={{ flexDirection: "row", alignItems: "center", gap: SPACING.sm }}
                  >
                    <Text variant="meta" tone="muted" style={{ width: 40 }}>
                      {formatMonthString(month, "monthShort")}
                    </Text>
                    <View
                      style={{
                        flex: 1,
                        height: 8,
                        borderRadius: 999,
                        overflow: "hidden",
                        backgroundColor: colors.chartTrack,
                      }}
                    >
                      <View
                        style={{
                          width: `${Math.round((total / max) * 100)}%`,
                          height: "100%",
                          borderRadius: 999,
                          backgroundColor: categoryColor(colors, color),
                        }}
                      />
                    </View>
                    <Text variant="metaMedium" style={{ fontVariant: ["tabular-nums"] }}>
                      {formatMinorUnits(total, currency.currencyCode)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })
      )}
    </View>
  );
}
