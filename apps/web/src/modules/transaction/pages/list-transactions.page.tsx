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
import { BulkActionsBar } from "../components/transaction-list/bulk-actions-bar";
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
import { ArrowDownIcon, ArrowUpIcon } from "@phosphor-icons/react";
import { useCallback, useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { TransactionDetailDialog } from "../components/transaction-detail-dialog";

const route = getRouteApi("/_auth/transaction/");

function toggle(set: ReadonlySet<string>, id: string) {
  const next = new Set(set);

  if (next.has(id)) next.delete(id);
  else next.add(id);

  return next;
}

export default function ListTransactionsPage() {
  const t = useTranslate();
  const [selected, setSelected] = useState<TransactionRow | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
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
      setSelectedIds(new Set());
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
          {selecting ? (
            <BulkActionsBar
              selectedIds={selectedIds}
              pageIds={data.rows.map((row) => row.id)}
              onSelectAll={() =>
                setSelectedIds(new Set(data.rows.map((row) => row.id)))
              }
              onClear={() => setSelectedIds(new Set())}
              onDone={() => {
                setSelecting(false);
                setSelectedIds(new Set());
              }}
            />
          ) : (
            <div className="mb-3 flex flex-wrap justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  setFilters({
                    ...filters,
                    order: filters.order === "desc" ? "asc" : "desc",
                  })
                }
              >
                {filters.order === "desc" ? (
                  <ArrowDownIcon aria-hidden className="size-4" />
                ) : (
                  <ArrowUpIcon aria-hidden className="size-4" />
                )}
                {filters.order === "desc"
                  ? t("transaction.order.newest")
                  : t("transaction.order.oldest")}
              </Button>
              <MarkPastDuePaidButton rows={data.rows} />
              {data.rows.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelecting(true)}
                >
                  {t("transaction.bulk.start")}
                </Button>
              )}
            </div>
          )}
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
            <TransactionRows
              transactions={data.rows}
              selectedIds={selecting ? selectedIds : undefined}
              onSelect={(row) =>
                selecting ? setSelectedIds(toggle(selectedIds, row.id)) : setSelected(row)
              }
            />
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
