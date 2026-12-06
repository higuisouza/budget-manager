import type { PendingItem } from "@budget-manager/client";
import { useTransactionQuery } from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@budget-manager/ui/components/card";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";
import { TrendUpIcon } from "@phosphor-icons/react";
import { useState } from "react";

import {
  RecordFigure,
  RecordGlyph,
  RecordList,
  RecordRow,
} from "@/components/record-row";
import { categoryColorVarOrNeutral } from "@/modules/category/colors";
import { TransactionDetailDialog } from "@/modules/transaction/components/transaction-detail-dialog";

export function LargestExpensesList({
  items,
  monthLabel,
}: {
  items: PendingItem[];
  monthLabel: string;
}) {
  const { t, formatDateString } = useI18n();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useTransactionQuery(selectedId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.largest.title")}</CardTitle>
        <CardDescription>
          {t("dashboard.largest.description", { month: monthLabel })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("dashboard.largest.empty")}
          </p>
        ) : (
          <RecordList label={t("dashboard.largest.title")}>
            {items.map((item) => (
              <RecordRow
                key={item.id}
                label={t("dashboard.pending.open", { name: item.name })}
                onSelect={() => setSelectedId(item.id)}
                glyph={
                  <RecordGlyph color={categoryColorVarOrNeutral(item.categoryColor)}>
                    <TrendUpIcon className="size-5" />
                  </RecordGlyph>
                }
                primary={item.name}
                meta={[
                  formatDateString(item.occurrenceDate, "monthDay"),
                  item.categoryName ?? t("category.uncategorized"),
                  item.walletName ?? item.creditCardName ?? t("common.none"),
                ]}
                trailing={
                  <RecordFigure>
                    {formatMinorUnits(item.amountCents, item.walletCurrencyCode)}
                  </RecordFigure>
                }
              />
            ))}
          </RecordList>
        )}
      </CardContent>

      {selected.data && selected.data.id === selectedId && (
        <TransactionDetailDialog
          key={selected.data.id}
          transaction={selected.data}
          onClose={() => setSelectedId(null)}
        />
      )}
    </Card>
  );
}
