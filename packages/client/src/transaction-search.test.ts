import { describe, expect, test } from "bun:test";
import { TransactionKind, TransactionStatus } from "@budget-manager/schemas";

import {
  filtersFromSearch,
  parseTransactionSearch,
  searchFromFilters,
} from "./transaction-search";
import { defaultTransactionFilters, walletAccountValue } from "./transaction";

const today = new Date(2026, 6, 15);

describe("parseTransactionSearch", () => {
  test("keeps known values and drops the rest", () => {
    expect(
      parseTransactionSearch({
        q: "rent",
        kind: "expense",
        status: "bogus",
        from: "2026-07-01",
        to: "2026-07-31",
        page: "3",
        extra: "x",
      }),
    ).toEqual({
      q: "rent",
      kind: TransactionKind.EXPENSE,
      from: "2026-07-01",
      to: "2026-07-31",
      page: 3,
    });
  });

  test("only keeps a newest-first order", () => {
    expect(parseTransactionSearch({ order: "desc" })).toEqual({ order: "desc" });
    expect(parseTransactionSearch({ order: "asc" })).toEqual({});
    expect(parseTransactionSearch({ order: "random" })).toEqual({});
  });

  test("drops a half or reversed range and a first page", () => {
    expect(parseTransactionSearch({ from: "2026-07-01" })).toEqual({});
    expect(
      parseTransactionSearch({ from: "2026-07-31", to: "2026-07-01", page: 1 }),
    ).toEqual({});
    expect(parseTransactionSearch({ from: "July", to: "2026-07-01" })).toEqual(
      {},
    );
  });
});

describe("filters round trip", () => {
  test("an empty search is the default filters", () => {
    expect(filtersFromSearch({}, today)).toEqual(
      defaultTransactionFilters(today),
    );
    expect(searchFromFilters(defaultTransactionFilters(today), 1, today)).toEqual(
      {},
    );
  });

  test("set filters survive the trip", () => {
    const filters = {
      ...defaultTransactionFilters(today),
      accountId: walletAccountValue("w1"),
      status: TransactionStatus.WAITING_PAYMENT,
      dateFrom: "2026-06-01",
      dateTo: "2026-06-30",
      order: "desc" as const,
    };
    const search = searchFromFilters(filters, 2, today);

    expect(search).toEqual({
      account: "wallet:w1",
      status: TransactionStatus.WAITING_PAYMENT,
      from: "2026-06-01",
      to: "2026-06-30",
      order: "desc",
      page: 2,
    });
    expect(filtersFromSearch(parseTransactionSearch(search), today)).toEqual(
      filters,
    );
  });
});
