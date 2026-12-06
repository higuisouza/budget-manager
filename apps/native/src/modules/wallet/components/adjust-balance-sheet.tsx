import { balanceAdjustment, type WalletRow } from "@budget-manager/client";
import { useAdjustWalletBalanceMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { formatMinorUnits } from "@budget-manager/money";
import { TransactionKind } from "@budget-manager/schemas";
import { useState } from "react";

import { CurrencyInput } from "@/components/ui/currency-input";
import { Field } from "@/components/ui/field";
import { FormSheet } from "@/components/ui/form-sheet";
import { Text } from "@/components/ui/text";

export function AdjustBalanceSheet({
  wallet,
  open,
  onOpenChange,
}: {
  wallet: WalletRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslate();
  const [actualCents, setActualCents] = useState(wallet.balanceCents);
  const mutation = useAdjustWalletBalanceMutation();
  const adjustment = balanceAdjustment(wallet.balanceCents, actualCents);

  const outcome = adjustment
    ? t(
        adjustment.kind === TransactionKind.INCOME
          ? "wallet.adjust.income"
          : "wallet.adjust.expense",
        { amount: formatMinorUnits(adjustment.amountCents, wallet.currencyCode) },
      )
    : t("wallet.adjust.none");

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("wallet.adjust.title", { name: wallet.name })}
      description={t("wallet.adjust.description")}
      submitLabel={t("wallet.adjust.submit")}
      submittingLabel={t("wallet.adjust.submitting")}
      isSubmitting={mutation.isPending}
      onSubmit={() => {
        if (!adjustment) return;
        mutation.mutate(
          {
            walletId: wallet.id,
            currentCents: wallet.balanceCents,
            actualCents,
          },
          { onSuccess: () => onOpenChange(false) },
        );
      }}
    >
      <Text tone="muted">
        {t("wallet.adjust.current")}:{" "}
        {formatMinorUnits(wallet.balanceCents, wallet.currencyCode)}
      </Text>
      <Field label={t("wallet.adjust.actual")} description={outcome}>
        <CurrencyInput
          value={actualCents}
          currencyCode={wallet.currencyCode}
          allowNegative
          accessibilityLabel={t("wallet.adjust.actual")}
          onValueChange={setActualCents}
        />
      </Field>
    </FormSheet>
  );
}
