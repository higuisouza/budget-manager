import { OutboxKind, type OutboxEntry, type OutboxStatus } from "@budget-manager/client";
import {
  useCategoryOptionsQuery,
  useCreditCardOptionsQuery,
  useOutbox,
  useWalletOptionsQuery,
} from "@budget-manager/client/react";
import { TransactionKind } from "@budget-manager/schemas";

export type QueuedRow = {
  id: string;
  kind: TransactionKind;
  name: string;
  amountCents: number;
  currencyCode: string | null;
  occurrenceDate: string;
  accountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  status: OutboxStatus;
  error: string | null;
};

type Named = { id: string; name: string; currencyCode?: string };

function find(list: readonly Named[] | undefined, id: string | null) {
  return id ? list?.find((item) => item.id === id) : undefined;
}

export function useQueuedRows() {
  const outbox = useOutbox();
  const { data: wallets } = useWalletOptionsQuery();
  const { data: cards } = useCreditCardOptionsQuery();
  const { data: categories } = useCategoryOptionsQuery();

  function toRow(entry: OutboxEntry): QueuedRow {
    const shared = {
      id: entry.id,
      name: entry.input.name,
      amountCents: entry.input.amountCents,
      occurrenceDate: entry.input.occurrenceDate,
      status: entry.status,
      error: entry.error,
    };

    switch (entry.kind) {
      case OutboxKind.TRANSACTION: {
        const wallet = find(wallets, entry.input.walletId);
        const category = find(categories, entry.input.categoryId);

        return {
          ...shared,
          kind: entry.input.kind,
          currencyCode: wallet?.currencyCode ?? null,
          accountName: wallet?.name ?? null,
          categoryId: entry.input.categoryId,
          categoryName: category?.name ?? null,
        };
      }
      case OutboxKind.TRANSFER: {
        const from = find(wallets, entry.input.fromWalletId);
        const to = find(wallets, entry.input.toWalletId);

        return {
          ...shared,
          kind: TransactionKind.TRANSFER_OUT,
          currencyCode: from?.currencyCode ?? null,
          accountName:
            from && to ? `${from.name} → ${to.name}` : (from?.name ?? null),
          categoryId: null,
          categoryName: null,
        };
      }
      case OutboxKind.CARD_PURCHASE: {
        const card = find(cards, entry.input.creditCardId);
        const category = find(categories, entry.input.categoryId);

        return {
          ...shared,
          kind: TransactionKind.CREDIT_CARD_PURCHASE,
          currencyCode: card?.currencyCode ?? null,
          accountName: card?.name ?? null,
          categoryId: entry.input.categoryId,
          categoryName: category?.name ?? null,
        };
      }
    }
  }

  return { ...outbox, rows: outbox.entries.map(toRow) };
}
