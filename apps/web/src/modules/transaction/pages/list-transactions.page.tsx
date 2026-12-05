import { useTranslate } from "@budget-manager/i18n/react";
import { Pagination } from "@/components/pagination";
import { getErrorMessage } from "@budget-manager/client";
import { Button } from "@budget-manager/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@budget-manager/ui/components/empty";
import { Skeleton } from "@budget-manager/ui/components/skeleton";
import { CreateTransactionMenu } from "../components/create-transaction-menu";
import { ExportTransactionsButton } from "../components/export-transactions-button";
import { MarkPastDuePaidButton } from "../components/mark-past-due-paid-button";
import { TransactionPeriodFilter } from "../components/transaction-period-filter";
import { TransactionFilters } from "../components/transaction-list/transaction-filters";
import { TransactionRows } from "../components/transaction-list/transaction-rows";
import { TransactionSummary } from "../components/transaction-list/transaction-summary";
import { useTransactionSummaryQuery } from "@budget-manager/client/react";
import { useTransactionsQuery } from "@budget-manager/client/react";
import { usePreferredCurrency } from "@budget-manager/client/react";
import {
  filtersFromSearch,
  isTransactionFiltered,
  searchFromFilters,
  type TransactionFiltersState,
  type TransactionRow,
} from "@budget-manager/client";
import { useCallback, useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { TransactionDetailDialog } from "../components/transaction-detail-dialog";

const route = getRouteApi("/_auth/transaction/");

export default function ListTransactionsPage() {
  const t = useTranslate();
  const [selected, setSelected] = useState<TransactionRow | null>(null);
  const preferredCurrency: string = usePreferredCurrency();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const searchKey = JSON.stringify(search);
  const [state, setState] = useState(() => ({
    filters: filtersFromSearch(search),
    page: search.page ?? 1,
    searchKey,
  }));

  if (
    searchKey !== state.searchKey &&
    searchKey !== JSON.stringify(searchFromFilters(state.filters, state.page))
  ) {
    setState({
      filters: filtersFromSearch(search),
      page: search.page ?? 1,
      searchKey,
    });
  }

  const { filters, page } = state;

  const commit = useCallback(
    (next: TransactionFiltersState, nextPage: number, replace: boolean) => {
      const nextSearch = searchFromFilters(next, nextPage);
      setState({
        filters: next,
        page: nextPage,
        searchKey: JSON.stringify(nextSearch),
      });
      void navigate({ search: nextSearch, replace });
    },
    [navigate],
  );

  const setFilters = useCallback(
    (next: TransactionFiltersState) => commit(next, 1, true),
    [commit],
  );

  const setPage = useCallback(
    (next: number) => commit(filters, Math.max(1, next), false),
    [commit, filters],
  );

  const { data, isPending, isError, error, refetch, isRefetching, isFetching } =
    useTransactionsQuery(filters, page);

  // Its own query, keyed on the filters alone: the totals cover every matching
  // row, so turning a page must not refetch them.
  const summary = useTransactionSummaryQuery(filters);

  const isFiltered = isTransactionFiltered(filters);

  return (
    <div>
      <PageHeader title={t("transaction.title")}>
        <TransactionPeriodFilter filters={filters} onFiltersChange={setFilters} />
        <ExportTransactionsButton
          filters={filters}
          disabled={!data || data.total === 0}
        />
        <CreateTransactionMenu />
      </PageHeader>

      <TransactionFilters filters={filters} onFiltersChange={setFilters} />

      {isPending ? (
        <div
          className="space-y-2"
          role="status"
          aria-label={t("transaction.loading")}
        >
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : isError ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>{t("transaction.loadFailed")}</EmptyTitle>
            <EmptyDescription>{getErrorMessage(error)}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => void refetch()} disabled={isRefetching}>
              {isRefetching ? t("common.retrying") : t("common.retry")}
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <MarkPastDuePaidButton rows={data.rows} />
          {data.rows.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  {isFiltered
                    ? t("transaction.emptyFiltered.title")
                    : t("transaction.empty.title")}
                </EmptyTitle>
                <EmptyDescription>
                  {isFiltered
                    ? t("transaction.emptyFiltered.description")
                    : t("transaction.empty.description")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <TransactionRows transactions={data.rows} onSelect={setSelected} />
          )}
          {summary.data ? (
            <TransactionSummary
              currencies={summary.data.currencies}
              rangeTo={filters.dateTo}
              total={data.total}
              preferredCurrency={preferredCurrency}
              isFetching={summary.isFetching}
            />
          ) : null}
          <Pagination
            page={page}
            total={data.total}
            onPageChange={setPage}
            isFetching={isFetching}
            resource="transactions"
          />

          {/* Keyed on the row, so reopening on a different transaction starts
              the detail view fresh rather than reusing the last one's state. */}
          {selected && (
            <TransactionDetailDialog
              key={selected.id}
              transaction={selected}
              onClose={() => setSelected(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
