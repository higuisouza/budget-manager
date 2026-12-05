import { randomUUID } from "node:crypto";

import { beforeAll, describe, expect, test } from "bun:test";

import { errorCodeOf, signUpClient } from "../support/api";
import { requireServer } from "../support/env";
import {
  balanceOf,
  card,
  cardPurchase,
  listTransactions,
  seedBasics,
  transaction,
  transfer,
} from "../support/fixtures";

beforeAll(async () => {
  await requireServer();
});

async function freshAccount() {
  const client = (await signUpClient()).client;
  const seed = await seedBasics(client);

  return { client, ...seed };
}

describe("a create retried with the same client id", () => {
  test("writes one transaction and answers both calls with it", async () => {
    const { client, checking } = await freshAccount();
    const id = randomUUID();
    const input = { ...transaction(checking.id, { amountCents: 12_000 }), id };

    const first = await client.transaction.create.mutate(input);
    const second = await client.transaction.create.mutate(input);

    expect(first.id).toBe(id);
    expect(second.id).toBe(id);
    expect(
      (await listTransactions(client, { walletId: checking.id })).length,
    ).toBe(1);
    expect((await balanceOf(client, checking.id)).settled).toBe(88_000);
  });

  test("survives two concurrent attempts", async () => {
    const { client, checking } = await freshAccount();
    const input = { ...transaction(checking.id), id: randomUUID() };

    await Promise.all([
      client.transaction.create.mutate(input),
      client.transaction.create.mutate(input),
    ]);

    expect(
      (await listTransactions(client, { walletId: checking.id })).length,
    ).toBe(1);
  });

  test("still succeeds once its wallet has been archived", async () => {
    const { client, checking } = await freshAccount();
    const input = { ...transaction(checking.id), id: randomUUID() };

    await client.transaction.create.mutate(input);
    await client.wallet.archive.mutate({ id: checking.id });

    expect((await client.transaction.create.mutate(input)).id).toBe(input.id);
  });

  test("writes one pair of transfer legs, concurrently too", async () => {
    const { client, checking, savings } = await freshAccount();
    const input = {
      ...transfer(checking.id, savings.id, { amountCents: 30_000 }),
      id: randomUUID(),
    };

    const [first, second] = await Promise.all([
      client.transaction.createTransfer.mutate(input),
      client.transaction.createTransfer.mutate(input),
    ]);
    const third = await client.transaction.createTransfer.mutate(input);

    for (const legs of [first, second, third]) {
      expect(legs.length).toBe(2);
      expect(legs.every((leg) => leg.transferGroupId === input.id)).toBe(true);
    }

    expect((await balanceOf(client, checking.id)).settled).toBe(70_000);
    expect((await balanceOf(client, savings.id)).settled).toBe(30_000);
  });

  test("writes one card purchase", async () => {
    const { client } = await freshAccount();
    const creditCard = await client.creditCard.create.mutate(card());
    const input = { ...cardPurchase(creditCard.id), id: randomUUID() };

    await client.transaction.createCardPurchase.mutate(input);
    await client.transaction.createCardPurchase.mutate(input);

    expect(
      (await listTransactions(client, { creditCardId: creditCard.id })).length,
    ).toBe(1);
  });

  test("refuses an id another account already used", async () => {
    const owner = await freshAccount();
    const other = await freshAccount();
    const id = randomUUID();

    await owner.client.transaction.create.mutate({
      ...transaction(owner.checking.id),
      id,
    });

    expect(
      await errorCodeOf(
        other.client.transaction.create.mutate({
          ...transaction(other.checking.id),
          id,
        }),
      ),
    ).toBe("CONFLICT");
    const [ownedLeg] = await owner.client.transaction.createTransfer.mutate({
      ...transfer(owner.checking.id, owner.savings.id),
      id: randomUUID(),
    });

    expect(
      await errorCodeOf(
        other.client.transaction.createTransfer.mutate({
          ...transfer(other.checking.id, other.savings.id),
          id: ownedLeg?.transferGroupId ?? undefined,
        }),
      ),
    ).toBe("CONFLICT");
  });
});
