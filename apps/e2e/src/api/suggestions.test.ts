import { TransactionKind } from "@budget-manager/schemas";
import { beforeAll, describe, expect, test } from "bun:test";

import { signUpClient, type ApiClient } from "../support/api";
import { requireServer } from "../support/env";
import { seedBasics, transaction } from "../support/fixtures";

let api: ApiClient;
let seed: Awaited<ReturnType<typeof seedBasics>>;

beforeAll(async () => {
  await requireServer();
  api = (await signUpClient()).client;
  seed = await seedBasics(api);

  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "Bakery 50%",
      amountCents: 1_000,
      occurrenceDate: "2026-06-01",
    }),
  );
  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      name: "bakery 50%",
      amountCents: 1_500,
      occurrenceDate: "2026-07-01",
      categoryId: seed.groceries.id,
    }),
  );
  await api.transaction.create.mutate(
    transaction(seed.checking.id, {
      kind: TransactionKind.INCOME,
      name: "Bakery refund",
      amountCents: 500,
      occurrenceDate: "2026-07-02",
    }),
  );
});

describe("transaction suggestions", () => {
  test("offers the latest use of a description, matched literally", async () => {
    const result = await api.transaction.suggestions.query({
      kind: TransactionKind.EXPENSE,
      search: "50%",
    });

    expect(result).toEqual([
      {
        name: "bakery 50%",
        categoryId: seed.groceries.id,
        amountCents: 1_500,
      },
    ]);
  });

  test("is scoped to the kind and the caller", async () => {
    const income = await api.transaction.suggestions.query({
      kind: TransactionKind.INCOME,
      search: "bak",
    });
    expect(income.map((row) => row.name)).toEqual(["Bakery refund"]);

    const stranger = (await signUpClient()).client;
    const none = await stranger.transaction.suggestions.query({
      kind: TransactionKind.EXPENSE,
      search: "bak",
    });
    expect(none).toEqual([]);
  });
});
