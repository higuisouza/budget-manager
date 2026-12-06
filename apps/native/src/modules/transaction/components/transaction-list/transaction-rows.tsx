import { dayTotals, type TransactionRow } from "@budget-manager/client";
import { useEnumLabels } from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import {
  CREDITED_TRANSACTION_KINDS,
  TransactionKind,
  TransactionStatus,
} from "@budget-manager/schemas";
import { Feather } from "@expo/vector-icons";
import { Fragment } from "react";
import { View } from "react-native";

import {
  RecordGlyph,
  RecordGroupHeader,
  RecordList,
  RecordRow,
  RecordTag,
  type RecordTagTone,
} from "@/components/record-row";
import { Text } from "@/components/ui/text";
import { categoryColor } from "@/modules/category/colors";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

/**
 * The glyph says what kind of movement this is; its tint says which category it
 * spends. Neither is the message — the meta line names both in words, so the
 * circle is decoration and stays hidden from assistive tech.
 */
const KIND_ICONS: Record<TransactionKind, FeatherName> = {
  [TransactionKind.INCOME]: "arrow-down",
  [TransactionKind.EXPENSE]: "arrow-up",
  [TransactionKind.TRANSFER_IN]: "repeat",
  [TransactionKind.TRANSFER_OUT]: "repeat",
  [TransactionKind.CREDIT_CARD_PURCHASE]: "credit-card",
  [TransactionKind.CREDIT_CARD_PAYMENT]: "dollar-sign",
};

const STATUS_TONE: Record<TransactionStatus, RecordTagTone> = {
  [TransactionStatus.PAID]: "positive",
  [TransactionStatus.WAITING_PAYMENT]: "warning",
  [TransactionStatus.CANCELLED]: "neutral",
};

/**
 * The ledger as a list of movements rather than a grid of columns: a row is one
 * thing that happened, so its description, what it spends and where it sits read
 * as a single block, with the amount opposite. Eight nowrap columns put the figure
 * a reader is scanning for at the far edge of a phone.
 *
 * The rows themselves are the shared `RecordRow`; what this file adds is the day
 * grouping, which no other listing has — a date is stated once and ruled off
 * rather than repeated on every row.
 */
export function TransactionRows({
  transactions,
  onSelect,
  selectedIds,
}: {
  transactions: TransactionRow[];
  onSelect: (transaction: TransactionRow) => void;
  selectedIds?: ReadonlySet<string>;
}) {
  const { t, formatDateString } = useI18n();
  const labels = useEnumLabels();
  const colors = useColors();

  // Rows arrive sorted by date, so grouping never reorders — it only stops the
  // same date being restated on every row.
  const groups: { date: string; rows: TransactionRow[] }[] = [];

  for (const transaction of transactions) {
    const last = groups.at(-1);

    if (last && last.date === transaction.occurrenceDate) {
      last.rows.push(transaction);
    } else {
      groups.push({ date: transaction.occurrenceDate, rows: [transaction] });
    }
  }

  return (
    <RecordList label={t("transaction.caption")}>
      {groups.map((group) => (
        <Fragment key={group.date}>
          <View style={{ marginTop: SPACING.md }}>
            <RecordGroupHeader
              label={formatDateString(group.date, "day")}
              trailing={dayTotals(group.rows).map(formatSigned).join(" · ")}
            />
          </View>
          {group.rows.map((transaction) => {
            const isCredit = CREDITED_TRANSACTION_KINDS.includes(
              transaction.kind,
            );
            const ink = transaction.categoryColor
              ? categoryColor(colors, transaction.categoryColor)
              : colors.mutedForeground;

            const isSelected = selectedIds?.has(transaction.id);

            return (
              <RecordRow
                key={transaction.id}
                label={
                  selectedIds
                    ? t("transaction.bulk.select", { name: transaction.name })
                    : t("transaction.detail.open", { name: transaction.name })
                }
                onSelect={() => onSelect(transaction)}
                selected={selectedIds ? isSelected : undefined}
                glyph={
                  selectedIds ? (
                    <View
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: isSelected ? 0 : 1.5,
                        borderColor: colors.border,
                        backgroundColor: isSelected
                          ? colors.primary
                          : "transparent",
                      }}
                    >
                      {isSelected ? (
                        <Feather
                          name="check"
                          size={20}
                          color={colors.primaryForeground}
                        />
                      ) : null}
                    </View>
                  ) : (
                    <RecordGlyph color={ink}>
                      <Feather
                        name={KIND_ICONS[transaction.kind]}
                        size={20}
                        color={ink}
                      />
                    </RecordGlyph>
                  )
                }
                primary={transaction.name}
                // What it spends and where it sits, in that order — and nothing else.
                // The meta line is one line that clips, and a phone shows about two
                // parts of it, so the kind and the repeats label would be words the
                // reader never sees at the cost of the account name they do. Both are
                // stated in the detail sheet the row opens, and the kind is already
                // the glyph.
                meta={[
                  transaction.categoryName ?? t("category.uncategorized"),
                  transaction.walletName ??
                    transaction.creditCardName ??
                    t("common.none"),
                ]}
                tag={
                  <RecordTag tone={STATUS_TONE[transaction.status]}>
                    {labels.transactionStatus(transaction.status)}
                  </RecordTag>
                }
                trailing={
                  <Text
                    variant="figureRow"
                    tone={isCredit ? "success" : "default"}
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {`${isCredit ? "+" : "−"}${formatMinorUnits(
                      transaction.amountCents,
                      transaction.walletCurrencyCode ?? "BRL",
                    )}`}
                  </Text>
                }
              />
            );
          })}
        </Fragment>
      ))}
    </RecordList>
  );
}

function formatSigned({
  currencyCode,
  netCents,
}: {
  currencyCode: string;
  netCents: number;
}) {
  const sign = netCents > 0 ? "+" : netCents < 0 ? "−" : "";

  return `${sign}${formatMinorUnits(Math.abs(netCents), currencyCode)}`;
}
