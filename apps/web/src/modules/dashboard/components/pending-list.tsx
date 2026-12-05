import {
  useEnumLabels,
  useTransactionQuery,
} from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@budget-manager/ui/components/card";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";
import { ClockIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { buttonVariants } from "@budget-manager/ui/components/button";
import type { PendingItem } from "@budget-manager/client";

import {
  RecordFigure,
  RecordGlyph,
  RecordList,
  RecordRow,
  RecordTag,
} from "@/components/record-row";
import { categoryColorVarOrNeutral } from "@/modules/category/colors";
import { TransactionDetailDialog } from "@/modules/transaction/components/transaction-detail-dialog";

/**
 * A row here is the same record the ledger lists, so it opens the same detail
 * dialog — Mark as paid, edit and delete included. `PendingItem` is only a
 * projection, so the full row is fetched by id when one is picked; sending the
 * reader to the ledger instead landed them on the current month, which does not
 * hold the overdue rows this list exists to surface.
 */
export function PendingList({
  items,
  today,
}: {
  items: PendingItem[];
  today: string;
}) {
  const { t, formatDateString } = useI18n();
  const labels = useEnumLabels();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useTransactionQuery(selectedId);
  const overdueCount = items.filter((item) => item.occurrenceDate < today)
    .length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.pending.title")}</CardTitle>
        <CardDescription>
          {overdueCount > 0
            ? t("dashboard.pending.overdue", { count: overdueCount })
            : t("dashboard.pending.none")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {t("dashboard.pending.empty")}
          </p>
        ) : (
          <RecordList label={t("dashboard.pending.title")}>
            {items.map((item) => {
              const overdue = item.occurrenceDate < today;

              return (
                <RecordRow
                  key={item.id}
                  label={t("dashboard.pending.open", { name: item.name })}
                  onSelect={() => setSelectedId(item.id)}
                  glyph={
                    <RecordGlyph
                      color={
                        overdue
                          ? "var(--destructive)"
                          : categoryColorVarOrNeutral(item.categoryColor)
                      }
                    >
                      <ClockIcon className="size-5" />
                    </RecordGlyph>
                  }
                  primary={item.name}
                  meta={[
                    formatDateString(item.occurrenceDate, "monthDay"),
                    item.walletName ?? item.creditCardName ?? t("common.none"),
                    item.categoryName ?? t("category.uncategorized"),
                    labels.transactionKind(item.kind),
                  ]}
                  tag={
                    overdue ? (
                      <RecordTag tone="negative">
                        {t("dashboard.pending.overdueFlag")}
                      </RecordTag>
                    ) : undefined
                  }
                  trailing={
                    <RecordFigure tone={overdue ? "negative" : "default"}>
                      {formatMinorUnits(
                        item.amountCents,
                        item.walletCurrencyCode,
                      )}
                    </RecordFigure>
                  }
                />
              );
            })}
          </RecordList>
        )}
      </CardContent>

      {items.length > 0 && (
        <CardContent className="pt-0">
          <Link
            to="/transaction"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {t("dashboard.pending.action")}
          </Link>
        </CardContent>
      )}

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
