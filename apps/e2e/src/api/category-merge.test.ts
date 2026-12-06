import { CategoryType, WalletCurrency } from "@budget-manager/schemas";
import { beforeAll, describe, expect, test } from "bun:test";

import { errorCodeOf, signUpClient } from "../support/api";
import { requireServer } from "../support/env";
import {
  budget,
  category,
  listCategories,
  listTransactions,
  transaction,
  wallet,
} from "../support/fixtures";

beforeAll(async () => {
  await requireServer();
});

async function setup() {
  const client = (await signUpClient()).client;
  const checking = await client.wallet.create.mutate(
    wallet({ currencyCode: WalletCurrency.BRL }),
  );
  const [food, groceries, salary] = await Promise.all([
    client.category.create.mutate(category({ name: "Food" })),
    client.category.create.mutate(category({ name: "Groceries" })),
    client.category.create.mutate(
      category({ name: "Salary", type: CategoryType.INCOME }),
    ),
  ]);

  return { client, checking, food, groceries, salary };
}

describe("category merge", () => {
  test("moves rows and budgets to the target and deletes the source", async () => {
    const { client, checking, food, groceries } = await setup();
    await client.transaction.create.mutate(
      transaction(checking.id, { categoryId: food.id }),
    );
    await client.transaction.create.mutate(
      transaction(checking.id, { categoryId: food.id, name: "Bakery" }),
    );
    await client.budget.create.mutate(budget(food.id));

    const result = await client.category.merge.mutate({
      sourceId: food.id,
      targetId: groceries.id,
    });

    expect(result).toEqual({ id: groceries.id, moved: 2 });
    const rows = await listTransactions(client, {});
    expect(rows.every((row) => row.categoryId === groceries.id)).toBe(true);
    const categories = await listCategories(client, { includeArchived: true });
    expect(categories.map((c) => c.id)).not.toContain(food.id);
    const budgets = await client.budget.getAll.query({});
    expect(budgets.rows.map((b) => b.categoryId)).toEqual([groceries.id]);
  });

  test("refuses mismatched types, self merges, two budgets and strangers", async () => {
    const { client, food, groceries, salary } = await setup();

    expect(
      await errorCodeOf(
        client.category.merge.mutate({ sourceId: food.id, targetId: salary.id }),
      ),
    ).toBe("CONFLICT");
    expect(
      await errorCodeOf(
        client.category.merge.mutate({ sourceId: food.id, targetId: food.id }),
      ),
    ).toBe("CONFLICT");

    await client.budget.create.mutate(budget(food.id));
    await client.budget.create.mutate(budget(groceries.id));
    expect(
      await errorCodeOf(
        client.category.merge.mutate({ sourceId: food.id, targetId: groceries.id }),
      ),
    ).toBe("CONFLICT");

    const stranger = (await signUpClient()).client;
    expect(
      await errorCodeOf(
        stranger.category.merge.mutate({ sourceId: food.id, targetId: groceries.id }),
      ),
    ).toBe("NOT_FOUND");
  });
});
