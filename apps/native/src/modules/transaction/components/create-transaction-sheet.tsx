import { preferredWalletId, todayAsDateString } from "@budget-manager/client";
import {
  useCreateRecurringMutation,
  useCreateTransactionMutation,
  useTransactionForm,
  useWalletOptionsQuery,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import {
  RecurrenceType,
  TransactionKind,
  type TransactionFormDto,
  TransactionStatus,
} from "@budget-manager/schemas";
import { useSelector } from "@tanstack/react-form";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FormSheet } from "@/components/ui/form-sheet";
import { useResetOnOpen } from "@/hooks/use-reset-on-open";
import { useLastWalletId } from "@/lib/last-wallet";
import {
  NO_REPEAT_STATE,
  RepeatsFields,
} from "@/modules/transaction/components/repeats-fields";
import type { RepeatState } from "@/modules/transaction/components/repeats-fields";
import {
  TransactionFormFields,
} from "@/modules/transaction/components/transaction-form-fields";

export function CreateTransactionSheet({
  open,
  onOpenChange,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaults?: Partial<TransactionFormDto>;
}) {
  const t = useTranslate();
  const createMutation = useCreateTransactionMutation();
  const createSeriesMutation = useCreateRecurringMutation();
  const [repeat, setRepeat] = useState<RepeatState>(NO_REPEAT_STATE);

  const { data: wallets } = useWalletOptionsQuery();
  const [lastWalletId, rememberWallet] = useLastWalletId();
  const firstWalletId = preferredWalletId(wallets, lastWalletId);
  const addAnother = useRef(false);

  const form = useTransactionForm({
    defaultValues: {
      kind: TransactionKind.EXPENSE,
      status: TransactionStatus.PAID,
      name: "",
      amountCents: 0,
      occurrenceDate: todayAsDateString(),
      walletId: firstWalletId,
      categoryId: null,
      notes: null,
      ...defaults,
    },
    onSubmit: async (values) => {
      // One form, two destinations: a repeating transaction becomes a series, a
      // plain one stays a single ledger row.
      if (!repeat.enabled) {
        await createMutation.mutateAsync(values);
      } else {
        await createSeriesMutation.mutateAsync({
          kind: values.kind,
          name: values.name,
          amountCents: values.amountCents,
          categoryId: values.categoryId,
          walletId: values.walletId,
          creditCardId: null,
          notes: values.notes,
          recurrenceType: repeat.recurrenceType,
          interval: repeat.interval,
          installments:
            repeat.recurrenceType === RecurrenceType.FIXED
              ? repeat.installments
              : null,
          startsOn: values.occurrenceDate,
        });
      }

      rememberWallet(values.walletId);

      if (addAnother.current) {
        addAnother.current = false;
        form.reset({ ...values, name: "", amountCents: 0, notes: null });
        setRepeat(NO_REPEAT_STATE);

        return;
      }

      handleOpenChange(false);
    },
  });

  // Reset on open as well as close: the date defaults to today and the wallet to
  // the first one, both read from outside the form — a sheet opened after midnight
  // would otherwise offer yesterday, and a wallet created since would not be
  // preselected.
  function handleOpenChange(next: boolean) {
    onOpenChange(next);
    form.reset();
    setRepeat(NO_REPEAT_STATE);
  }

  useResetOnOpen(open, form.reset);

  // Wallets may land while the sheet is already open, and a wallet created since the
  // last visit should win — `dontUpdateMeta` keeps that from marking the field touched
  // and revealing an error the user has not caused.
  useEffect(() => {
    const current = form.getFieldValue("walletId");
    const untouched = !form.getFieldMeta("walletId")?.isTouched;

    if (
      firstWalletId &&
      (!current || (untouched && !defaults?.walletId && current !== firstWalletId))
    ) {
      form.setFieldValue("walletId", firstWalletId, { dontUpdateMeta: true });
    }
  }, [firstWalletId, form, defaults?.walletId]);

  const isSubmitting = useSelector(form.store, (state) => state.isSubmitting);

  return (
    <FormSheet
      open={open}
      onOpenChange={handleOpenChange}
      title={t("transaction.create.title")}
      description={t("transaction.create.description")}
      submitLabel={
        repeat.enabled
          ? t("transaction.create.submitSeries")
          : t("transaction.create.submit")
      }
      submittingLabel={t("common.creating")}
      isSubmitting={isSubmitting}
      onSubmit={() => {
        addAnother.current = false;
        void form.handleSubmit();
      }}
    >
      <TransactionFormFields form={form} suggest>
        <RepeatsFields value={repeat} onChange={setRepeat} />
      </TransactionFormFields>
      <Button
        variant="outline"
        label={t("transaction.create.submitAndAddAnother")}
        disabled={isSubmitting}
        onPress={() => {
          addAnother.current = true;
          void form.handleSubmit();
        }}
      />
    </FormSheet>
  );
}
