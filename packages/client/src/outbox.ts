import type {
  CardPurchaseFormDto,
  TransactionFormDto,
  TransferFormDto,
} from "@budget-manager/schemas";

import { getErrorMessage } from "./errors";

export const OutboxKind = {
  TRANSACTION: "transaction",
  TRANSFER: "transfer",
  CARD_PURCHASE: "cardPurchase",
} as const;

export type OutboxKind = (typeof OutboxKind)[keyof typeof OutboxKind];

export type OutboxInputs = {
  [OutboxKind.TRANSACTION]: TransactionFormDto;
  [OutboxKind.TRANSFER]: TransferFormDto;
  [OutboxKind.CARD_PURCHASE]: CardPurchaseFormDto;
};

export type OutboxStatus = "pending" | "failed";

type EntryOf<K extends OutboxKind> = {
  id: string;
  kind: K;
  input: OutboxInputs[K] & { id: string };
  status: OutboxStatus;
  error: string | null;
  queuedAt: string;
};

export type OutboxEntry = { [K in OutboxKind]: EntryOf<K> }[OutboxKind];

export type OutboxStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type SyncVerdict = "retry" | "stop" | "reject";

const RETRYABLE_CODES = new Set([
  "INTERNAL_SERVER_ERROR",
  "TIMEOUT",
  "TOO_MANY_REQUESTS",
  "BAD_GATEWAY",
  "SERVICE_UNAVAILABLE",
  "GATEWAY_TIMEOUT",
  "CLIENT_CLOSED_REQUEST",
]);

type ErrorData = { code?: unknown; subscriptionRequired?: unknown } | null;

function errorData(error: unknown): ErrorData | undefined {
  if (typeof error !== "object" || error === null || !("data" in error)) {
    return undefined;
  }

  return (error as { data?: ErrorData }).data;
}

export function classifySyncError(error: unknown): SyncVerdict {
  const data = errorData(error);
  const code = typeof data?.code === "string" ? data.code : undefined;

  if (data?.subscriptionRequired === true) {
    return "stop";
  }

  if (code === undefined || RETRYABLE_CODES.has(code)) {
    return "retry";
  }

  if (code === "UNAUTHORIZED") {
    return "stop";
  }

  return "reject";
}

export const OUTBOX_STORAGE_KEY = "kivo-outbox";

export type Outbox = ReturnType<typeof createOutbox>;

export function createOutbox({
  storage,
  send,
  onSynced,
  now = () => new Date(),
}: {
  storage: OutboxStorage;
  send: (entry: OutboxEntry) => Promise<unknown>;
  onSynced: () => void;
  now?: () => Date;
}) {
  let entries: readonly OutboxEntry[] = [];
  let loaded: Promise<void> | null = null;
  let flushing: Promise<void> | null = null;
  const listeners = new Set<() => void>();

  function commit(next: readonly OutboxEntry[]) {
    entries = next;
    listeners.forEach((listener) => listener());

    return next.length === 0
      ? storage.removeItem(OUTBOX_STORAGE_KEY)
      : storage.setItem(OUTBOX_STORAGE_KEY, JSON.stringify(next));
  }

  function load() {
    loaded ??= storage.getItem(OUTBOX_STORAGE_KEY).then(
      (raw) => {
        const stored = raw ? (JSON.parse(raw) as OutboxEntry[]) : [];
        const queuedMeanwhile = entries.filter(
          (entry) => !stored.some((s) => s.id === entry.id),
        );

        entries = [...stored, ...queuedMeanwhile];
        listeners.forEach((listener) => listener());
      },
      () => undefined,
    );

    return loaded;
  }

  async function enqueue<K extends OutboxKind>(
    kind: K,
    input: OutboxInputs[K] & { id: string },
  ) {
    await load();

    if (entries.some((entry) => entry.id === input.id)) {
      return;
    }

    const entry = {
      id: input.id,
      kind,
      input,
      status: "pending",
      error: null,
      queuedAt: now().toISOString(),
    } as OutboxEntry;

    await commit([...entries, entry]);
  }

  async function drain() {
    await load();

    let synced = 0;

    for (const entry of entries.filter((e) => e.status === "pending")) {
      if (!entries.some((e) => e.id === entry.id && e.status === "pending")) {
        continue;
      }

      try {
        await send(entry);
        synced += 1;
        await commit(entries.filter((e) => e.id !== entry.id));
      } catch (error) {
        if (classifySyncError(error) !== "reject") {
          break;
        }

        await commit(
          entries.map((e) =>
            e.id === entry.id
              ? { ...e, status: "failed", error: getErrorMessage(error) }
              : e,
          ),
        );
      }
    }

    if (synced > 0) {
      onSynced();
    }
  }

  function flush() {
    flushing ??= drain().finally(() => {
      flushing = null;
    });

    return flushing;
  }

  async function retry(id: string) {
    await commit(
      entries.map((e) =>
        e.id === id ? { ...e, status: "pending", error: null } : e,
      ),
    );

    return flush();
  }

  async function discard(id: string) {
    await commit(entries.filter((e) => e.id !== id));
  }

  async function clear() {
    await commit([]);
  }

  return {
    load,
    enqueue,
    flush,
    retry,
    discard,
    clear,
    getSnapshot: () => entries,
    subscribe: (listener: () => void) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };
}
