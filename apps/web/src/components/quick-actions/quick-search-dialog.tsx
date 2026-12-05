import type { TransactionRow } from "@budget-manager/client";
import {
  QUICK_SEARCH_MIN_LENGTH,
  useTransactionSearchQuery,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@budget-manager/ui/components/dialog";
import { Input } from "@budget-manager/ui/components/input";
import { useEffect, useState } from "react";

import { TransactionRows } from "@/modules/transaction/components/transaction-list/transaction-rows";

function useDebounced(value: string, delay = 250) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function QuickSearchDialog({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (transaction: TransactionRow) => void;
}) {
  const t = useTranslate();
  const [term, setTerm] = useState("");
  const debounced = useDebounced(term);
  const ready = debounced.trim().length >= QUICK_SEARCH_MIN_LENGTH;
  const { data, isFetching } = useTransactionSearchQuery(debounced);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("quickSearch.title")}</DialogTitle>
          <DialogDescription>{t("quickSearch.description")}</DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          aria-label={t("quickSearch.label")}
          placeholder={t("quickSearch.label")}
        />
        <div
          className="max-h-[60vh] min-h-24 overflow-y-auto transition-opacity data-[fetching]:opacity-60"
          data-fetching={isFetching ? "" : undefined}
        >
          {!ready ? (
            <p className="text-sm text-muted-foreground">
              {t("quickSearch.hint", { min: QUICK_SEARCH_MIN_LENGTH })}
            </p>
          ) : data && data.rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("quickSearch.empty")}
            </p>
          ) : data ? (
            <>
              <TransactionRows transactions={data.rows} onSelect={onSelect} />
              {data.total > data.rows.length && (
                <p className="mt-3 text-sm text-muted-foreground">
                  {t("quickSearch.more", {
                    shown: data.rows.length,
                    total: data.total,
                  })}
                </p>
              )}
            </>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
