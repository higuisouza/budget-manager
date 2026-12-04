import { RecurrenceType } from "@budget-manager/schemas";
import { beforeAll, describe, expect, test } from "bun:test";

import { signUpClient, type ApiClient } from "../support/api";
import { requireServer, SERVER_URL, WEB_URL } from "../support/env";
import {
  budget,
  card,
  cardPurchase,
  listCategories,
  listTransactions,
  listWallets,
  recurring,
  seedBasics,
  transaction,
  transfer,
} from "../support/fixtures";

beforeAll(async () => {
  await requireServer();
});

async function populatedAccount() {
  const { client, cookie } = await signUpClient();
  const { checking, savings, groceries } = await seedBasics(client);
  const visa = await client.creditCard.create.mutate(
    card({ defaultBillingWalletId: checking.id }),
  );

  await client.transaction.create.mutate(
    transaction(checking.id, { categoryId: groceries.id }),
  );
  await client.transaction.createTransfer.mutate(
    transfer(checking.id, savings.id),
  );
  await client.transaction.createCardPurchase.mutate(
    cardPurchase(visa.id, { categoryId: groceries.id }),
  );
  await client.recurring.create.mutate(
    recurring({
      walletId: checking.id,
      categoryId: groceries.id,
      recurrenceType: RecurrenceType.MONTHLY,
    }),
  );
  await client.budget.create.mutate(budget(groceries.id));

  return { client, cookie };
}

async function onboardingCompleted(cookie: string) {
  const res = await fetch(`${SERVER_URL}/api/auth/get-session`, {
    headers: { Origin: WEB_URL, cookie },
  });
  const body = (await res.json()) as {
    user: { onboardingCompleted?: boolean };
  } | null;

  return body?.user.onboardingCompleted;
}

async function counts(client: ApiClient) {
  const [wallets, categories, cards, budgets, series, rows] = await Promise.all(
    [
      client.wallet.getAll.query({ includeArchived: true }),
      client.category.getAll.query({ includeArchived: true }),
      client.creditCard.getAll.query({ includeArchived: true }),
      client.budget.getAll.query({}),
      client.recurring.getAll.query({}),
      listTransactions(client, { dateFrom: "2000-01-01", dateTo: "2100-12-31" }),
    ],
  );

  return {
    wallets: wallets.total,
    categories: categories.total,
    cards: cards.total,
    budgets: budgets.total,
    series: series.total,
    transactions: rows.length,
  };
}

describe("account.reset", () => {
  test("deletes every record the account owns and reopens onboarding", async () => {
    const { client, cookie } = await populatedAccount();

    const before = await counts(client);

    expect(before.transactions).toBeGreaterThan(0);
    expect(before.series).toBe(1);
    expect(before.budgets).toBe(1);
    expect(await onboardingCompleted(cookie)).toBe(true);

    await client.account.reset.mutate();

    expect(await counts(client)).toEqual({
      wallets: 0,
      categories: 0,
      cards: 0,
      budgets: 0,
      series: 0,
      transactions: 0,
    });
    expect(await onboardingCompleted(cookie)).toBe(false);
  });

  test("leaves other accounts untouched", async () => {
    const other = await populatedAccount();
    const before = await counts(other.client);
    const { client } = await populatedAccount();

    await client.account.reset.mutate();

    expect(await counts(other.client)).toEqual(before);
  });

  test("the account can be set up again afterwards", async () => {
    const { client } = await populatedAccount();

    await client.account.reset.mutate();
    await seedBasics(client);

    expect((await listWallets(client)).length).toBe(2);
    expect((await listCategories(client)).length).toBe(2);
  });
});
