import {
  CategoryType,
  TransactionKind,
  TransactionStatus,
  WalletCurrency,
} from "@budget-manager/schemas";
import { beforeAll, describe, expect, test } from "bun:test";

import { errorCodeOf, signUpClient } from "../support/api";
import { requireServer } from "../support/env";
import { cardPurchase, card, category, transaction, wallet } from "../support/fixtures";

beforeAll(async () => {
  await requireServer();
});

describe("budget.categoryHistory", () => {
  test("totals each month before the anchor, per currency, and averages them", async () => {
    const client = (await signUpClient()).client;
    const [brl, usd, food] = await Promise.all([
      client.wallet.create.mutate(wallet({ currencyCode: WalletCurrency.BRL })),
      client.wallet.create.mutate(
        wallet({ name: "Dollars", currencyCode: WalletCurrency.USD }),
      ),
      client.category.create.mutate(category({ name: "Food" })),
    ]);
    const visa = await client.creditCard.create.mutate(card());

    const rows = [
      transaction(brl.id, { categoryId: food.id, amountCents: 3_000, occurrenceDate: "2026-04-30" }),
      transaction(brl.id, { categoryId: food.id, amountCents: 6_000, occurrenceDate: "2026-05-01" }),
      transaction(brl.id, {
        categoryId: food.id,
        amountCents: 1_000,
        occurrenceDate: "2026-06-15",
        status: TransactionStatus.CANCELLED,
      }),
      transaction(usd.id, { categoryId: food.id, amountCents: 900, occurrenceDate: "2026-07-31" }),
      transaction(brl.id, { categoryId: food.id, amountCents: 5_000, occurrenceDate: "2026-08-01" }),
    ];
    for (const row of rows) await client.transaction.create.mutate(row);
    await client.transaction.createCardPurchase.mutate(
      cardPurchase(visa.id, {
        categoryId: food.id,
        amountCents: 3_000,
        occurrenceDate: "2026-07-10",
      }),
    );

    const history = await client.budget.categoryHistory.query({
      categoryId: food.id,
      before: "2026-08",
      months: 3,
    });

    expect(history).toEqual({
      months: ["2026-05", "2026-06", "2026-07"],
      currencies: [
        { currencyCode: "BRL", totals: [6_000, 0, 3_000], averageCents: 3_000 },
        { currencyCode: "USD", totals: [0, 0, 900], averageCents: 300 },
      ],
    });

    const stranger = (await signUpClient()).client;
    expect(
      await errorCodeOf(
        stranger.budget.categoryHistory.query({
          categoryId: food.id,
          before: "2026-08",
          months: 3,
        }),
      ),
    ).toBe("NOT_FOUND");
  });

  test("reads an income category's income", async () => {
    const client = (await signUpClient()).client;
    const checking = await client.wallet.create.mutate(wallet());
    const salary = await client.category.create.mutate(
      category({ name: "Salary", type: CategoryType.INCOME }),
    );
    await client.transaction.create.mutate(
      transaction(checking.id, {
        kind: TransactionKind.INCOME,
        categoryId: salary.id,
        amountCents: 50_000,
        occurrenceDate: "2026-07-05",
      }),
    );

    const history = await client.budget.categoryHistory.query({
      categoryId: salary.id,
      before: "2026-08",
      months: 2,
    });

    expect(history.currencies).toEqual([
      { currencyCode: "BRL", totals: [0, 50_000], averageCents: 25_000 },
    ]);
  });
});
