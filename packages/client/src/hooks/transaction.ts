import { t } from "@budget-manager/i18n";
import { TransactionStatus } from "@budget-manager/schemas";
import type {
  CardPaymentFormDto,
  CardPurchaseFormDto,
  DeleteTransactionDto,
  ImportTransactionsDto,
  TransactionFormDto,
  TransactionKind,
  TransferFormDto,
  TransferGroupIdDto,
} from "@budget-manager/schemas";
import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { balanceAdjustment } from "../balance-adjustment";
import { todayAsDateString } from "../date-range";
import { useQueueableCreate } from "../offline";
import { OutboxKind } from "../outbox";
import { api } from "../runtime";
import {
  type TransactionFiltersState,
  type TransactionRow,
  transactionSummaryQueryInput,
  transactionsQueryInput,
} from "../transaction";
import { buildTransactionsCsv } from "../transaction-export";
import { useApiMutation } from "../use-api-mutation";

type WireTransactionRow = Omit<
  TransactionRow,
  "paidAt" | "createdAt" | "updatedAt"
> & {
  paidAt: string | Date | null;
  createdAt: string | Date;
  updatedAt: string | Date;
};

function toTransactionRow(row: WireTransactionRow): TransactionRow {
  return {
    ...row,
    paidAt: row.paidAt ? new Date(row.paidAt) : null,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  };
}

export function useTransactionsQuery(
  filters?: TransactionFiltersState,
  page = 1,
) {
  const trpc = api();

  return useQuery({
    ...trpc.transaction.getAll.queryOptions(transactionsQueryInput(filters, page)),
    select: (data) => ({
      total: data.total,
      rows: data.rows.map(toTransactionRow),
    }),
  });
}

export const QUICK_SEARCH_MIN_LENGTH = 2;
export const QUICK_SEARCH_LIMIT = 8;
export const SUGGESTION_MIN_LENGTH = 2;

export function useTransactionSearchQuery(term: string) {
  const search = term.trim();

  return useQuery({
    ...api().transaction.getAll.queryOptions({
      search,
      limit: QUICK_SEARCH_LIMIT,
      offset: 0,
      order: "desc",
    }),
    enabled: search.length >= QUICK_SEARCH_MIN_LENGTH,
    placeholderData: keepPreviousData,
    select: (data) => ({
      total: data.total,
      rows: data.rows.map(toTransactionRow),
    }),
  });
}

export type SuggestableKind =
  | typeof TransactionKind.INCOME
  | typeof TransactionKind.EXPENSE
  | typeof TransactionKind.CREDIT_CARD_PURCHASE;

export function useTransactionSuggestionsQuery(
  kind: SuggestableKind,
  term: string,
) {
  const search = term.trim();

  return useQuery({
    ...api().transaction.suggestions.queryOptions({ kind, search }),
    enabled: search.length >= SUGGESTION_MIN_LENGTH,
    staleTime: 30_000,
  });
}

/**
 * One row in the ledger's own shape, for a screen that only holds a projection of it
 * — the dashboard's awaiting-payment list — and still has to open the full record.
 */
export function useTransactionQuery(id: string | null) {
  return useQuery({
    ...api().transaction.getById.queryOptions({ id: id ?? "" }),
    enabled: id !== null,
    select: toTransactionRow,
  });
}

/**
 * Every row the filters match, not the page in view, as the CSV the export writes.
 * Pages through `getAll` at the server's own ceiling, through the query cache, so a
 * page the list already holds is not fetched twice.
 */
export function useExportTransactionsMutation() {
  const queryClient = useQueryClient();

  return useApiMutation<
    { csv: string; count: number },
    TransactionFiltersState
  >({
    mutationFn: async (filters) => {
      const rows: TransactionRow[] = [];

      for (let page = 1; ; page += 1) {
        const data = await queryClient.fetchQuery(
          api().transaction.getAll.queryOptions(
            transactionsQueryInput(filters, page),
          ),
        );

        rows.push(...data.rows.map(toTransactionRow));

        if (data.rows.length === 0 || rows.length >= data.total) break;
      }

      return { csv: buildTransactionsCsv(rows), count: rows.length };
    },
  });
}

/**
 * Its own query, keyed on the filters alone: the totals cover every matching row, so
 * turning a page must neither change them nor refetch them. `keepPreviousData` holds
 * the previous figures rather than dropping the table out of the page.
 */
export function useTransactionSummaryQuery(filters?: TransactionFiltersState) {
  return useQuery({
    ...api().transaction.summary.queryOptions(
      transactionSummaryQueryInput(filters),
    ),
    placeholderData: keepPreviousData,
  });
}

export type TransferLeg = {
  id: string;
  kind: TransactionKind;
  walletId: string | null;
};

/** A transfer is two rows sharing a group id; an editor needs both legs. */
export function useTransferQuery(
  transferGroupId: string,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    ...api().transaction.getTransfer.queryOptions({ transferGroupId }),
    enabled,
    select: (rows): TransferLeg[] =>
      rows.map((row) => ({
        id: row.id,
        kind: row.kind,
        walletId: row.walletId,
      })),
  });
}

/**
 * Wallet balances, card outstanding figures, statement totals and budget meters are all
 * derived from these rows, so a mutation here has to reach every one of them.
 */
function transactionInvalidations() {
  const trpc = api();

  return [
    trpc.transaction.getAll.queryFilter(),
    trpc.transaction.getById.queryFilter(),
    // The figures under the list are derived, so they move with every row.
    trpc.transaction.summary.queryFilter(),
    trpc.transaction.getTransfer.queryFilter(),
    trpc.wallet.getAll.queryFilter(),
    // Card purchases and payments move a card's outstanding balance.
    trpc.creditCard.getAll.queryFilter(),
    trpc.creditCard.bills.queryFilter(),
    // A budget measures spending, so a row is exactly what moves its meters.
    trpc.budget.getMonth.queryFilter(),
    trpc.budget.categoryHistory.queryFilter(),
    trpc.budget.periods.queryFilter(),
    trpc.dashboard.getSummary.queryFilter(),
  ];
}

export function useCreateTransactionMutation() {
  const mutation = useApiMutation<unknown, TransactionFormDto & { id?: string }>({
    mutationFn: api().transaction.create.mutationOptions().mutationFn,
    successMessage: t("transaction.toast.created"),
    invalidateQueries: transactionInvalidations(),
    queueable: true,
  });

  return useQueueableCreate(OutboxKind.TRANSACTION, mutation);
}

export function useAdjustWalletBalanceMutation() {
  const create = api().transaction.create.mutationOptions().mutationFn;

  return useApiMutation<
    unknown,
    { walletId: string; currentCents: number; actualCents: number }
  >({
    mutationFn: async ({ walletId, currentCents, actualCents }, context) => {
      const adjustment = balanceAdjustment(currentCents, actualCents);

      if (!adjustment || !create) return null;

      return create(
        {
          ...adjustment,
          walletId,
          name: t("wallet.adjust.transactionName"),
          status: TransactionStatus.PAID,
          occurrenceDate: todayAsDateString(),
          categoryId: null,
          notes: null,
        },
        context,
      );
    },
    successMessage: t("wallet.adjust.toast"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useImportTransactionsMutation() {
  return useApiMutation<unknown, ImportTransactionsDto>({
    mutationFn: api().transaction.import.mutationOptions().mutationFn,
    successMessage: t("transaction.import.toast.imported"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useUpdateTransactionMutation() {
  return useApiMutation<unknown, TransactionFormDto & { id: string }>({
    mutationFn: api().transaction.update.mutationOptions().mutationFn,
    successMessage: t("transaction.toast.updated"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useCreateTransferMutation() {
  const mutation = useApiMutation<unknown, TransferFormDto & { id?: string }>({
    mutationFn: api().transaction.createTransfer.mutationOptions().mutationFn,
    successMessage: t("transfer.toast.created"),
    invalidateQueries: transactionInvalidations(),
    queueable: true,
  });

  return useQueueableCreate(OutboxKind.TRANSFER, mutation);
}

export function useUpdateTransferMutation() {
  return useApiMutation<unknown, TransferFormDto & { transferGroupId: string }>({
    mutationFn: api().transaction.updateTransfer.mutationOptions().mutationFn,
    successMessage: t("transfer.toast.updated"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useDeleteTransferMutation() {
  return useApiMutation<unknown, TransferGroupIdDto>({
    mutationFn: api().transaction.deleteTransfer.mutationOptions().mutationFn,
    successMessage: t("transfer.toast.deleted"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useMarkTransactionPaidMutation() {
  return useApiMutation<unknown, DeleteTransactionDto>({
    mutationFn: api().transaction.markPaid.mutationOptions().mutationFn,
    successMessage: t("transaction.toast.markedPaid"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useMarkTransactionsPaidMutation() {
  return useApiMutation<{ count: number }, { ids: string[] }>({
    mutationFn: api().transaction.markPaidMany.mutationOptions().mutationFn,
    successMessage: t("transaction.bulkPaid.toast"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useDeleteTransactionsMutation() {
  return useApiMutation<{ count: number }, { ids: string[] }>({
    mutationFn: api().transaction.deleteMany.mutationOptions().mutationFn,
    successMessage: t("transaction.bulk.toast.deleted"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useSetTransactionsCategoryMutation() {
  return useApiMutation<
    { count: number; skipped: number },
    { ids: string[]; categoryId: string | null }
  >({
    mutationFn: api().transaction.setCategoryMany.mutationOptions().mutationFn,
    invalidateQueries: transactionInvalidations(),
  });
}

export function useDeleteTransactionMutation() {
  return useApiMutation<unknown, DeleteTransactionDto>({
    mutationFn: api().transaction.delete.mutationOptions().mutationFn,
    successMessage: t("transaction.toast.deleted"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useCreateCardPurchaseMutation() {
  const mutation = useApiMutation<unknown, CardPurchaseFormDto & { id?: string }>({
    mutationFn: api().transaction.createCardPurchase.mutationOptions().mutationFn,
    successMessage: t("cardPurchase.toast.created"),
    invalidateQueries: transactionInvalidations(),
    queueable: true,
  });

  return useQueueableCreate(OutboxKind.CARD_PURCHASE, mutation);
}

export function useUpdateCardPurchaseMutation() {
  return useApiMutation<unknown, CardPurchaseFormDto & { id: string }>({
    mutationFn: api().transaction.updateCardPurchase.mutationOptions().mutationFn,
    successMessage: t("cardPurchase.toast.updated"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useCreateCardPaymentMutation() {
  return useApiMutation<unknown, CardPaymentFormDto>({
    mutationFn: api().transaction.createCardPayment.mutationOptions().mutationFn,
    successMessage: t("cardPayment.toast.created"),
    invalidateQueries: transactionInvalidations(),
  });
}

export function useUpdateCardPaymentMutation() {
  return useApiMutation<unknown, CardPaymentFormDto & { id: string }>({
    mutationFn: api().transaction.updateCardPayment.mutationOptions().mutationFn,
    successMessage: t("cardPayment.toast.updated"),
    invalidateQueries: transactionInvalidations(),
  });
}
