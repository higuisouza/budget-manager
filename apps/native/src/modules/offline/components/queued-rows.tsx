import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import {
  CREDITED_TRANSACTION_KINDS,
  TransactionKind,
} from "@budget-manager/schemas";
import { Feather } from "@expo/vector-icons";

import {
  RecordGlyph,
  RecordGroupHeader,
  RecordList,
  RecordRow,
  RecordTag,
} from "@/components/record-row";
import { Text } from "@/components/ui/text";
import type { QueuedRow } from "@/modules/offline/components/use-queued-rows";
import { useColors } from "@/theme/theme-provider";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

const KIND_ICONS: Partial<Record<TransactionKind, FeatherName>> = {
  [TransactionKind.INCOME]: "arrow-down",
  [TransactionKind.EXPENSE]: "arrow-up",
  [TransactionKind.TRANSFER_OUT]: "repeat",
  [TransactionKind.CREDIT_CARD_PURCHASE]: "credit-card",
};

export function QueuedRowItem({
  row,
  onSelect,
}: {
  row: QueuedRow;
  onSelect?: () => void;
}) {
  const { t, formatDateString } = useI18n();
  const colors = useColors();
  const failed = row.status === "failed";
  const isCredit = CREDITED_TRANSACTION_KINDS.includes(row.kind);
  const ink = failed ? colors.destructive : colors.mutedForeground;
  const amount =
    row.currencyCode === null
      ? String(row.amountCents)
      : formatMinorUnits(row.amountCents, row.currencyCode);

  return (
    <RecordRow
      label={t("transaction.detail.open", { name: row.name })}
      onSelect={onSelect}
      glyph={
        <RecordGlyph color={ink}>
          <Feather
            name={failed ? "alert-circle" : (KIND_ICONS[row.kind] ?? "clock")}
            size={20}
            color={ink}
          />
        </RecordGlyph>
      }
      primary={row.name}
      meta={[
        formatDateString(row.occurrenceDate, "day"),
        row.categoryName,
        row.accountName,
      ]}
      tag={
        <RecordTag tone={failed ? "negative" : "neutral"}>
          {failed ? t("offline.status.failed") : t("offline.status.pending")}
        </RecordTag>
      }
      trailing={
        <Text
          variant="figureRow"
          tone={isCredit ? "success" : "default"}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {`${isCredit ? "+" : "−"}${amount}`}
        </Text>
      }
    />
  );
}

export function QueuedRows({
  rows,
  onSelect,
}: {
  rows: readonly QueuedRow[];
  onSelect: () => void;
}) {
  const { t } = useI18n();

  if (rows.length === 0) {
    return null;
  }

  return (
    <RecordList label={t("offline.sheet.title")}>
      <RecordGroupHeader label={t("offline.sheet.title")} />
      {rows.map((row) => (
        <QueuedRowItem key={row.id} row={row} onSelect={onSelect} />
      ))}
    </RecordList>
  );
}
