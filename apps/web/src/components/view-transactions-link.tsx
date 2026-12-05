import type { TransactionSearch } from "@budget-manager/client";
import { useTranslate } from "@budget-manager/i18n/react";
import { buttonVariants } from "@budget-manager/ui/components/button";
import { Link } from "@tanstack/react-router";

export function ViewTransactionsLink({ search }: { search: TransactionSearch }) {
  const t = useTranslate();

  return (
    <Link
      to="/transaction"
      search={search}
      className={buttonVariants({ variant: "outline" })}
    >
      {t("transaction.viewAll")}
    </Link>
  );
}
