import {
  RecordFigure,
  RecordGlyph,
  RecordList,
  RecordRow,
  RecordTag,
} from "@/components/record-row";
import { CreditCardIcon } from "@phosphor-icons/react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@budget-manager/ui/components/card";
import { useI18n } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { useCreditCardOptionsQuery } from "@budget-manager/client/react";
import { useState } from "react";
import { CreateCardPaymentDialog } from "@/modules/transaction/components/create-card-payment-dialog";
import { formatMinorUnits } from "@budget-manager/ui/lib/currency";
import type { StatementDue } from "@budget-manager/client";

// `as const` keeps each value a literal key, so `t` can see that none of them
// takes a placeholder.
const STATUS_KEYS = {
  open: "dashboard.statements.status.open",
  awaiting_payment: "dashboard.statements.status.awaiting_payment",
  paid: "dashboard.statements.status.paid",
} as const;

function isKnownStatus(status: string): status is keyof typeof STATUS_KEYS {
  return status in STATUS_KEYS;
}

export function StatementsDueList({
  statements,
  today,
}: {
  statements: StatementDue[];
  today: string;
}) {
  const { t, formatDateString } = useI18n();
  const { data: cards } = useCreditCardOptionsQuery();
  const [paying, setPaying] = useState<StatementDue | "any" | null>(null);

  function paymentDefaults(bill: StatementDue) {
    const card = cards?.find((entry) => entry.id === bill.creditCardId);

    return {
      name: t("cardPayment.defaultName", { card: bill.creditCardName }),
      amountCents: bill.remainingCents,
      creditCardId: bill.creditCardId,
      creditCardBillId: bill.id,
      ...(card?.defaultBillingWalletId
        ? { walletId: card.defaultBillingWalletId }
        : {}),
    };
  }
  const overdueCount = statements.filter((bill) => bill.dueAt < today).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.statements.title")}</CardTitle>
        <CardDescription>
          {overdueCount === 0
            ? t("dashboard.statements.none")
            : overdueCount === 1
              ? t("dashboard.statements.oneOverdue")
              : t("dashboard.statements.overdue", { count: overdueCount })}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {statements.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("dashboard.statements.empty")}
          </p>
        ) : (
          <RecordList label={t("dashboard.statements.title")}>
            {statements.map((bill) => {
              const overdue = bill.dueAt < today;

              return (
                <RecordRow
                  key={bill.id}
                  // Picking a statement is almost always about paying it, so the
                  // row opens the payment already filled in for that bill.
                  label={t("dashboard.statements.open", {
                    name: bill.creditCardName,
                  })}
                  onSelect={() => setPaying(bill)}
                  glyph={
                    <RecordGlyph
                      color={overdue ? "var(--destructive)" : undefined}
                    >
                      <CreditCardIcon className="size-5" />
                    </RecordGlyph>
                  }
                  primary={bill.creditCardName}
                  meta={[
                    t("dashboard.statements.due", {
                      date: formatDateString(bill.dueAt, "monthDay"),
                    }),
                    `${formatDateString(bill.periodStart, "monthDay")}–${formatDateString(bill.periodEnd, "monthDay")}`,
                    isKnownStatus(bill.status)
                      ? t(STATUS_KEYS[bill.status])
                      : bill.status,
                    bill.paidCents > 0
                      ? t("dashboard.statements.partiallyPaid", {
                          paid: formatMinorUnits(
                            bill.paidCents,
                            bill.currencyCode,
                          ),
                          total: formatMinorUnits(
                            bill.statementTotalCents,
                            bill.currencyCode,
                          ),
                        })
                      : null,
                  ]}
                  tag={
                    overdue ? (
                      <RecordTag tone="negative">
                        {t("dashboard.pending.overdueFlag")}
                      </RecordTag>
                    ) : null
                  }
                  trailing={
                    <RecordFigure tone={overdue ? "negative" : "default"}>
                      {formatMinorUnits(bill.remainingCents, bill.currencyCode)}
                    </RecordFigure>
                  }
                />
              );
            })}
          </RecordList>
        )}
      </CardContent>

      {statements.length > 0 && (
        <CardContent className="pt-0">
          <Button variant="outline" size="sm" onClick={() => setPaying("any")}>
            {t("dashboard.statements.action")}
          </Button>
        </CardContent>
      )}

      {paying && (
        <CreateCardPaymentDialog
          key={paying === "any" ? "any" : paying.id}
          open
          onOpenChange={(next) => {
            if (!next) setPaying(null);
          }}
          defaults={paying === "any" ? undefined : paymentDefaults(paying)}
        />
      )}
    </Card>
  );
}
