import type { PendingItem } from "@budget-manager/client";
import { useTransactionQuery } from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";

import { RecordGlyph, RecordList, RecordRow } from "@/components/record-row";
import { Card, CardHeader } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { categoryColorOrNeutral } from "@/modules/category/colors";
import { TransactionDetailSheet } from "@/modules/transaction/components/transaction-detail-sheet";
import { useColors } from "@/theme/theme-provider";

export function LargestExpensesList({
  items,
  monthLabel,
}: {
  items: PendingItem[];
  monthLabel: string;
}) {
  const { t, formatDateString } = useI18n();
  const colors = useColors();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useTransactionQuery(selectedId);

  return (
    <Card>
      <CardHeader
        title={t("dashboard.largest.title")}
        description={t("dashboard.largest.description", { month: monthLabel })}
      />

      {items.length === 0 ? (
        <Text variant="meta" tone="muted">
          {t("dashboard.largest.empty")}
        </Text>
      ) : (
        <RecordList label={t("dashboard.largest.title")}>
          {items.map((item) => {
            const ink = categoryColorOrNeutral(colors, item.categoryColor);

            return (
              <RecordRow
                key={item.id}
                label={t("dashboard.pending.open", { name: item.name })}
                onSelect={() => setSelectedId(item.id)}
                glyph={
                  <RecordGlyph color={ink}>
                    <Feather name="trending-up" size={20} color={ink} />
                  </RecordGlyph>
                }
                primary={item.name}
                meta={[
                  formatDateString(item.occurrenceDate, "monthDay"),
                  item.categoryName ?? t("category.uncategorized"),
                ]}
                trailing={
                  <Text variant="figureRow" style={{ fontVariant: ["tabular-nums"] }}>
                    {formatMinorUnits(item.amountCents, item.walletCurrencyCode)}
                  </Text>
                }
              />
            );
          })}
        </RecordList>
      )}

      {selected.data && selected.data.id === selectedId && (
        <TransactionDetailSheet
          key={selected.data.id}
          transaction={selected.data}
          onClose={() => setSelectedId(null)}
        />
      )}
    </Card>
  );
}
