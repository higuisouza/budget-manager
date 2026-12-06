import { balanceAdjustment, type WalletRow } from "@budget-manager/client";
import { useAdjustWalletBalanceMutation } from "@budget-manager/client/react";
import { TransactionKind } from "@budget-manager/schemas";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { CurrencyInput } from "@budget-manager/ui/components/currency-input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@budget-manager/ui/components/dialog";
import { Field, FieldDescription, FieldLabel } from "@budget-manager/ui/components/field";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";
import { useState } from "react";

export function AdjustBalanceDialog({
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("wallet.adjust.title", { name: wallet.name })}</DialogTitle>
          <DialogDescription>{t("wallet.adjust.description")}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          {t("wallet.adjust.current")}:{" "}
          <span className="font-semibold text-foreground tabular-nums">
            {formatMinorUnits(wallet.balanceCents, wallet.currencyCode)}
          </span>
        </p>
        <Field>
          <FieldLabel htmlFor="actual-balance">{t("wallet.adjust.actual")}</FieldLabel>
          <CurrencyInput
            id="actual-balance"
            value={actualCents}
            currencyCode={wallet.currencyCode}
            allowNegative
            onValueChange={setActualCents}
          />
          <FieldDescription aria-live="polite">{outcome}</FieldDescription>
        </Field>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            disabled={!adjustment || mutation.isPending}
            onClick={() =>
              mutation.mutate(
                {
                  walletId: wallet.id,
                  currentCents: wallet.balanceCents,
                  actualCents,
                },
                { onSuccess: () => onOpenChange(false) },
              )
            }
          >
            {mutation.isPending ? t("wallet.adjust.submitting") : t("wallet.adjust.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
