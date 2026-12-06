import {
  TransactionKind,
  TransactionRepeats,
  TransactionStatus,
} from "@budget-manager/schemas";

import {
  defaultTransactionFilters,
  TRANSACTION_FILTER_ALL,
  type TransactionFiltersState,
} from "./transaction";

export type TransactionSearch = {
  q?: string;
  account?: string;
  category?: string;
  kind?: TransactionKind;
  repeats?: TransactionRepeats;
  status?: TransactionStatus;
  from?: string;
  to?: string;
  order?: "desc";
  page?: number;
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(value: unknown) {
  if (typeof value === "number") return String(value);

  return typeof value === "string" && value.length > 0 && value.length <= 200
    ? value
    : undefined;
}

function member<T extends string>(values: readonly T[], value: unknown) {
  return values.find((candidate) => candidate === value);
}

export function parseTransactionSearch(
  raw: Record<string, unknown>,
): TransactionSearch {
  const search: TransactionSearch = {};
  const q = text(raw.q);
  const account = text(raw.account);
  const category = text(raw.category);
  const kind = member(Object.values(TransactionKind), raw.kind);
  const repeats = member(Object.values(TransactionRepeats), raw.repeats);
  const status = member(Object.values(TransactionStatus), raw.status);
  const from = text(raw.from);
  const to = text(raw.to);
  const page = Number(raw.page);

  if (q) search.q = q;
  if (account) search.account = account;
  if (category) search.category = category;
  if (kind) search.kind = kind;
  if (repeats) search.repeats = repeats;
  if (status) search.status = status;

  if (from && to && ISO_DATE.test(from) && ISO_DATE.test(to) && from <= to) {
    search.from = from;
    search.to = to;
  }

  if (raw.order === "desc") search.order = "desc";
  if (Number.isInteger(page) && page > 1) search.page = page;

  return search;
}

export function filtersFromSearch(
  search: TransactionSearch,
  today = new Date(),
): TransactionFiltersState {
  const defaults = defaultTransactionFilters(today);

  return {
    search: search.q ?? defaults.search,
    accountId: search.account ?? defaults.accountId,
    categoryId: search.category ?? defaults.categoryId,
    kind: search.kind ?? defaults.kind,
    repeats: search.repeats ?? defaults.repeats,
    status: search.status ?? defaults.status,
    dateFrom: search.from ?? defaults.dateFrom,
    dateTo: search.to ?? defaults.dateTo,
    order: search.order ?? defaults.order,
  };
}

export function searchFromFilters(
  filters: TransactionFiltersState,
  page = 1,
  today = new Date(),
): TransactionSearch {
  const defaults = defaultTransactionFilters(today);
  const search: TransactionSearch = {};

  if (filters.search) search.q = filters.search;
  if (filters.accountId !== TRANSACTION_FILTER_ALL) {
    search.account = filters.accountId;
  }
  if (filters.categoryId !== TRANSACTION_FILTER_ALL) {
    search.category = filters.categoryId;
  }
  if (filters.kind !== TRANSACTION_FILTER_ALL) search.kind = filters.kind;
  if (filters.repeats !== TRANSACTION_FILTER_ALL) {
    search.repeats = filters.repeats;
  }
  if (filters.status !== TRANSACTION_FILTER_ALL) search.status = filters.status;

  if (
    filters.dateFrom !== defaults.dateFrom ||
    filters.dateTo !== defaults.dateTo
  ) {
    search.from = filters.dateFrom;
    search.to = filters.dateTo;
  }

  if (filters.order === "desc") search.order = "desc";
  if (page > 1) search.page = page;

  return search;
}
