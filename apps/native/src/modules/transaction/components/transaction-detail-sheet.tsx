import {
  canDuplicate,
  transactionRepeatsLabel,
  type TransactionRow,
} from "@budget-manager/client";
import {
  useEnumLabels,
  useMarkTransactionPaidMutation,
  useRecurringSeriesQuery,
  useSetRecurringActiveMutation,
} from "@budget-manager/client/react";
import { useI18n } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import {
  CREDITED_TRANSACTION_KINDS,
  TransactionKind,
  TransactionStatus,
} from "@budget-manager/schemas";
import { Feather } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";

import { DetailRow, DetailSheet } from "@/components/detail-sheet";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { CategoryLabel } from "@/modules/category/components/category-label";
import { EditRecurringSheet } from "@/modules/recurring/components/edit-recurring-sheet";
import { DeleteTransactionSheet } from "@/modules/transaction/components/delete-transaction-sheet";
import { DuplicateTransactionSheet } from "@/modules/transaction/components/duplicate-transaction-sheet";
import { EditCardPaymentSheet } from "@/modules/transaction/components/edit-card-payment-sheet";
import { EditCardPurchaseSheet } from "@/modules/transaction/components/edit-card-purchase-sheet";
import { EditTransactionSheet } from "@/modules/transaction/components/edit-transaction-sheet";
import { EditTransferSheet } from "@/modules/transaction/components/edit-transfer-sheet";
import {
  DeleteScopeSheet,
  EditScopeSheet,
} from "@/modules/transaction/components/series-scope-sheet";
import { useColors } from "@/theme/theme-provider";
import { BORDER_WIDTH, SPACING } from "@/theme/tokens";

type NestedSheet =
  | "editScope"
  | "edit"
  | "series"
  | "duplicate"
  | "deleteScope"
  | "delete"
  | null;

/**
 * The row is the way in to a transaction, and this is what it opens: the record in
 * full, with every action on it gathered in one place. The ledger itself carries no
 * menu — an irreversible action one mis-tap from a reversible one, in a list of
 * hundreds of rows, is a trap, and the row already has somewhere to go.
 */
export function TransactionDetailSheet({
  transaction,
  onClose,
}: {
  transaction: TransactionRow;
  /** Dismisses the whole thing — the caller drops the selected row. */
  onClose: () => void;
}) {
  const { t, formatDateString } = useI18n();
  const labels = useEnumLabels();
  const colors = useColors();
  const [sheet, setSheet] = useState<NestedSheet>(null);
  const markPaidMutation = useMarkTransactionPaidMutation();
  const setActiveMutation = useSetRecurringActiveMutation();
  const templateId = transaction.templateId;
  const series = useRecurringSeriesQuery(templateId);

  const canMarkPaid = transaction.status === TransactionStatus.WAITING_PAYMENT;
  const transferGroupId = transaction.transferGroupId;
  const isCardPurchase =
    transaction.kind === TransactionKind.CREDIT_CARD_PURCHASE;
  const isCardPayment = transaction.kind === TransactionKind.CREDIT_CARD_PAYMENT;
  const isCredit = CREDITED_TRANSACTION_KINDS.includes(transaction.kind);

  // Each shape has its own editor; the plain form cannot carry a card reference or
  // a transfer pair, and the server rejects it if tried.
  const editLabel = transferGroupId
    ? t("transaction.action.editTransfer")
    : isCardPurchase
      ? t("transaction.action.editPurchase")
      : isCardPayment
        ? t("transaction.action.editPayment")
        : t("transaction.action.edit");

  /** Dismissing a nested sheet ends the whole interaction, as the row menu did. */
  function closeNested(next: boolean) {
    if (!next) onClose();
  }

  const amount = `${isCredit ? "+" : "−"}${formatMinorUnits(
    transaction.amountCents,
    transaction.walletCurrencyCode ?? "BRL",
  )}`;

  return (
    <>
      <DetailSheet
        // Derived, never a prop the screen owns: this component has to stay
        // mounted to hold the nested sheet it just opened.
        open={sheet === null}
        onOpenChange={(next) => {
          if (!next && sheet === null) onClose();
        }}
        title={t("transaction.detail.title")}
        description={transaction.name}
        amount={amount}
        actions={
          <>
            {canMarkPaid && (
              <Button
                label={t("transaction.action.markAsPaid")}
                leading={
                  <Feather
                    name="check"
                    size={16}
                    color={colors.primaryForeground}
                  />
                }
                loading={markPaidMutation.isPending}
                onPress={() =>
                  markPaidMutation.mutate(
                    { id: transaction.id },
                    { onSuccess: onClose },
                  )
                }
              />
            )}
            <View style={{ flexDirection: "row", gap: SPACING.sm }}>
              <Button
                variant="outline"
                label={editLabel}
                leading={
                  <Feather name="edit-2" size={16} color={colors.foreground} />
                }
                style={{ flex: 1 }}
                onPress={() => setSheet(series ? "editScope" : "edit")}
              />
              {canDuplicate(transaction) && (
                <Button
                  variant="outline"
                  label={t("transaction.action.duplicate")}
                  leading={
                    <Feather name="copy" size={16} color={colors.foreground} />
                  }
                  style={{ flex: 1 }}
                  onPress={() => setSheet("duplicate")}
                />
              )}
            </View>

            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: SPACING.sm,
                marginTop: SPACING.xs,
                paddingTop: SPACING.sm,
                borderTopWidth: BORDER_WIDTH,
                borderColor: colors.border,
              }}
            >
              {series && templateId ? (
                <Button
                  variant="ghost"
                  size="sm"
                  label={
                    series.isActive
                      ? t("transaction.action.pauseSeries")
                      : t("transaction.action.resumeSeries")
                  }
                  leading={
                    <Feather
                      name={series.isActive ? "pause" : "play"}
                      size={14}
                      color={colors.foreground}
                    />
                  }
                  disabled={setActiveMutation.isPending}
                  onPress={() =>
                    setActiveMutation.mutate(
                      { id: templateId, isActive: !series.isActive },
                      {
                        onSuccess: () =>
                          toast.success(
                            series.isActive
                              ? t("transaction.seriesPaused")
                              : t("transaction.seriesResumed"),
                          ),
                      },
                    )
                  }
                />
              ) : null}
              <View style={{ flex: 1 }} />
              <Button
                variant="destructive"
                size="sm"
                style={{ borderColor: "transparent" }}
                label={
                  transferGroupId
                    ? t("transaction.action.deleteTransfer")
                    : t("transaction.action.delete")
                }
                leading={
                  <Feather name="trash-2" size={14} color={colors.destructive} />
                }
                onPress={() => setSheet(series ? "deleteScope" : "delete")}
              />
            </View>
          </>
        }
      >
        <DetailRow label={t("common.date")}>
          {formatDateString(transaction.occurrenceDate, "day")}
        </DetailRow>
        <DetailRow label={t("common.account")}>
          {transaction.walletName ??
            transaction.creditCardName ??
            t("common.none")}
        </DetailRow>
        <DetailRow label={t("common.category")}>
          <CategoryLabel
            color={transaction.categoryColor}
            name={transaction.categoryName ?? t("category.uncategorized")}
            variant="metaMedium"
          />
        </DetailRow>
        <DetailRow label={t("transaction.filter.kind")}>
          {labels.transactionKind(transaction.kind)}
        </DetailRow>
        <DetailRow label={t("common.status")}>
          {labels.transactionStatus(transaction.status)}
        </DetailRow>
        <DetailRow label={t("transaction.column.repeats")}>
          {transactionRepeatsLabel(t, labels, transaction)}
        </DetailRow>
        {transaction.notes ? (
          <DetailRow label={t("common.notes")}>{transaction.notes}</DetailRow>
        ) : null}
      </DetailSheet>

      {sheet === "edit" &&
        (transferGroupId ? (
          <EditTransferSheet
            key={transaction.id}
            transaction={transaction}
            transferGroupId={transferGroupId}
            open
            onOpenChange={closeNested}
          />
        ) : isCardPurchase ? (
          <EditCardPurchaseSheet
            key={transaction.id}
            transaction={transaction}
            open
            onOpenChange={closeNested}
          />
        ) : isCardPayment ? (
          <EditCardPaymentSheet
            key={transaction.id}
            transaction={transaction}
            open
            onOpenChange={closeNested}
          />
        ) : (
          <EditTransactionSheet
            key={transaction.id}
            transaction={transaction}
            open
            onOpenChange={closeNested}
          />
        ))}

      {sheet === "duplicate" && (
        <DuplicateTransactionSheet
          transaction={transaction}
          onOpenChange={closeNested}
        />
      )}

      {sheet === "series" && series && (
        <EditRecurringSheet
          key={series.id}
          series={series}
          open
          onOpenChange={closeNested}
        />
      )}

      {sheet === "editScope" && (
        <EditScopeSheet
          transaction={transaction}
          onPick={(scope) => setSheet(scope === "series" ? "series" : "edit")}
          onOpenChange={(next) => {
            if (!next) setSheet(null);
          }}
        />
      )}

      {sheet === "deleteScope" && series && (
        <DeleteScopeSheet
          key={series.id}
          transaction={transaction}
          series={series}
          onOpenChange={closeNested}
        />
      )}

      {sheet === "delete" && (
        <DeleteTransactionSheet
          key={transaction.id}
          transaction={transaction}
          open
          onOpenChange={closeNested}
        />
      )}
    </>
  );
}
