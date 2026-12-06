import {
  defaultTransactionFilters,
  filtersFromSearch,
  isTransactionFiltered,
  parseTransactionSearch,
  type TransactionSearch,
  type TransactionFiltersState,
  type TransactionRow,
} from "@budget-manager/client";
import {
  usePagedFilters,
  usePreferredCurrency,
  useTransactionsQuery,
  useTransactionSummaryQuery,
} from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { ListError, ListLoading } from "@/components/list-state";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Pagination } from "@/components/ui/pagination";
import { Screen } from "@/components/ui/screen";
import { QueuedRows } from "@/modules/offline/components/queued-rows";
import { SyncSheet } from "@/modules/offline/components/sync-sheet";
import { useQueuedRows } from "@/modules/offline/components/use-queued-rows";
import { BulkActionsBar } from "@/modules/transaction/components/transaction-list/bulk-actions-bar";
import { ExportTransactionsButton } from "@/modules/transaction/components/export-transactions-button";
import { MarkPastDuePaidButton } from "@/modules/transaction/components/mark-past-due-paid-button";
import { TransactionDetailSheet } from "@/modules/transaction/components/transaction-detail-sheet";
import { TransactionFilters } from "@/modules/transaction/components/transaction-list/transaction-filters";
import { TransactionRows } from "@/modules/transaction/components/transaction-list/transaction-rows";
import { TransactionSummary } from "@/modules/transaction/components/transaction-list/transaction-summary";
import { useColors } from "@/theme/theme-provider";
import { SPACING } from "@/theme/tokens";

function toggle(set: ReadonlySet<string>, id: string) {
  const next = new Set(set);

  if (next.has(id)) next.delete(id);
  else next.add(id);

  return next;
}

export function ListTransactionsScreen() {
  const t = useTranslate();
  const colors = useColors();
  const [selected, setSelected] = useState<TransactionRow | null>(null);
  const [syncOpen, setSyncOpen] = useState(false);
  const queued = useQueuedRows();
  const preferredCurrency: string = usePreferredCurrency();
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const {
    filters,
    page,
    setFilters: setPagedFilters,
    setPage: setPagedPage,
  } = usePagedFilters<TransactionFiltersState>(defaultTransactionFilters());
  const setFilters = useCallback(
    (next: TransactionFiltersState) => {
      setSelectedIds(new Set());
      setPagedFilters(next);
    },
    [setPagedFilters],
  );
  const setPage = useCallback(
    (next: number) => {
      setSelectedIds(new Set());
      setPagedPage(next);
    },
    [setPagedPage],
  );
  const params = useLocalSearchParams<Record<string, string>>();
  const linkKey = params.link
    ? JSON.stringify({ link: params.link, ...parseTransactionSearch(params) })
    : null;

  useEffect(() => {
    if (!linkKey) return;

    const { link: _link, ...search } = JSON.parse(linkKey) as TransactionSearch & {
      link: string;
    };
    setPagedFilters(filtersFromSearch(search));
  }, [linkKey, setPagedFilters]);

  const { data, isPending, isError, error, refetch, isRefetching, isFetching } =
    useTransactionsQuery(filters, page);

  // Its own query, keyed on the filters alone: the totals cover every matching row,
  // so turning a page must not refetch them.
  const summary = useTransactionSummaryQuery(filters);

  const isFiltered = isTransactionFiltered(filters);

  return (
    <Screen onRefresh={() => void refetch()} refreshing={isRefetching}>
      {/* No page title: the screen is named by the bar above it — `PushedHeader`
          on a pushed screen, the tab bar on a tab. Repeating it costs a 32px row at
          the top of a phone and says nothing the reader cannot already see. */}

      <TransactionFilters filters={filters} onFiltersChange={setFilters} />

      <QueuedRows rows={queued.rows} onSelect={() => setSyncOpen(true)} />
      <SyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} />

      {isPending ? (
        <ListLoading label={t("transaction.loading")} />
      ) : isError ? (
        <ListError
          title={t("transaction.loadFailed")}
          error={error}
          onRetry={() => void refetch()}
          isRetrying={isRefetching}
        />
      ) : data.rows.length === 0 ? (
        <Empty
          title={
            isFiltered
              ? t("transaction.emptyFiltered.title")
              : t("transaction.empty.title")
          }
          description={
            isFiltered
              ? t("transaction.emptyFiltered.description")
              : t("transaction.empty.description")
          }
        />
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
          ) : null}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              gap: SPACING.sm,
            }}
          >
            {selecting ? null : (
              <Button
                variant="outline"
                size="sm"
                label={t("transaction.bulk.start")}
                onPress={() => setSelecting(true)}
              />
            )}
            <Button
              variant="ghost"
              size="sm"
              label={
                filters.order === "desc"
                  ? t("transaction.order.newest")
                  : t("transaction.order.oldest")
              }
              leading={
                <Feather
                  name={filters.order === "desc" ? "arrow-down" : "arrow-up"}
                  size={16}
                  color={colors.foreground}
                />
              }
              onPress={() =>
                setFilters({
                  ...filters,
                  order: filters.order === "desc" ? "asc" : "desc",
                })
              }
            />
          </View>
          {selecting ? null : <MarkPastDuePaidButton rows={data.rows} />}
          <TransactionRows
            transactions={data.rows}
            selectedIds={selecting ? selectedIds : undefined}
            onSelect={(row) =>
              selecting
                ? setSelectedIds(toggle(selectedIds, row.id))
                : setSelected(row)
            }
          />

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

          <ExportTransactionsButton filters={filters} />

          {/* Keyed on the row, so opening a different record rebuilds the sheet
              rather than carrying the previous one's nested state over. */}
          {selected && (
            <TransactionDetailSheet
              key={selected.id}
              transaction={selected}
              onClose={() => setSelected(null)}
            />
          )}
        </>
      )}
    </Screen>
  );
}
