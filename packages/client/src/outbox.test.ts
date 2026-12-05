import { TransactionKind, TransactionStatus } from "@budget-manager/schemas";
import { describe, expect, test } from "bun:test";

import {
  classifySyncError,
  createOutbox,
  OUTBOX_STORAGE_KEY,
  OutboxKind,
  type OutboxEntry,
  type OutboxStorage,
} from "./outbox";

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));

  const storage: OutboxStorage = {
    getItem: (key) => Promise.resolve(items.get(key) ?? null),
    setItem: (key, value) => {
      items.set(key, value);
      return Promise.resolve();
    },
    removeItem: (key) => {
      items.delete(key);
      return Promise.resolve();
    },
  };

  return { storage, items };
}

function expense(id: string, name = "Lunch") {
  return {
    id,
    kind: TransactionKind.EXPENSE,
    status: TransactionStatus.PAID,
    name,
    amountCents: 2_500,
    occurrenceDate: "2026-12-04",
    walletId: "6d1f6b26-6a4a-4f6f-9a1a-2a0d0f8a1111",
    categoryId: null,
    notes: null,
  } as const;
}

const trpcError = (code: string) =>
  Object.assign(new Error(code), { data: { code } });

function setup(
  send: (entry: OutboxEntry) => Promise<unknown>,
  initial?: Record<string, string>,
) {
  const { storage, items } = memoryStorage(initial);
  let synced = 0;
  const outbox = createOutbox({
    storage,
    send,
    onSynced: () => {
      synced += 1;
    },
  });

  return { outbox, items, syncedCalls: () => synced };
}

describe("classifySyncError", () => {
  test("retries a failure that never reached the server", () => {
    expect(classifySyncError(new TypeError("Network request failed"))).toBe(
      "retry",
    );
    expect(classifySyncError({ data: null })).toBe("retry");
  });

  test("retries a server-side failure", () => {
    expect(classifySyncError(trpcError("INTERNAL_SERVER_ERROR"))).toBe("retry");
    expect(classifySyncError(trpcError("TOO_MANY_REQUESTS"))).toBe("retry");
  });

  test("stops on an expired session without rejecting the write", () => {
    expect(classifySyncError(trpcError("UNAUTHORIZED"))).toBe("stop");
  });

  test("stops while the subscription has lapsed", () => {
    expect(
      classifySyncError(
        Object.assign(new Error("FORBIDDEN"), {
          data: { code: "FORBIDDEN", subscriptionRequired: true },
        }),
      ),
    ).toBe("stop");
  });

  test("rejects what the server refused on its merits", () => {
    expect(classifySyncError(trpcError("BAD_REQUEST"))).toBe("reject");
    expect(classifySyncError(trpcError("NOT_FOUND"))).toBe("reject");
    expect(classifySyncError(trpcError("CONFLICT"))).toBe("reject");
  });
});

describe("createOutbox", () => {
  test("persists what it queues and sends it in order", async () => {
    const sent: string[] = [];
    const { outbox, items, syncedCalls } = setup((entry) => {
      sent.push(entry.input.name);
      return Promise.resolve();
    });

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a", "First"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("b", "Second"));

    expect(
      (JSON.parse(items.get(OUTBOX_STORAGE_KEY) ?? "[]") as OutboxEntry[]).map(
        (e) => e.id,
      ),
    ).toEqual(["a", "b"]);

    await outbox.flush();

    expect(sent).toEqual(["First", "Second"]);
    expect(outbox.getSnapshot()).toEqual([]);
    expect(items.has(OUTBOX_STORAGE_KEY)).toBe(false);
    expect(syncedCalls()).toBe(1);
  });

  test("does not queue the same id twice", async () => {
    const { outbox } = setup(() => Promise.resolve());

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));

    expect(outbox.getSnapshot().length).toBe(1);
  });

  test("keeps everything pending when the network drops mid-flush", async () => {
    let calls = 0;
    const { outbox, syncedCalls } = setup(() => {
      calls += 1;
      return calls === 1
        ? Promise.resolve()
        : Promise.reject(new TypeError("Network request failed"));
    });

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("b"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("c"));
    await outbox.flush();

    expect(calls).toBe(2);
    expect(outbox.getSnapshot().map((e) => [e.id, e.status])).toEqual([
      ["b", "pending"],
      ["c", "pending"],
    ]);
    expect(syncedCalls()).toBe(1);
  });

  test("sets a refused write aside and carries on with the rest", async () => {
    const { outbox } = setup((entry) =>
      entry.id === "a"
        ? Promise.reject(trpcError("NOT_FOUND"))
        : Promise.resolve(),
    );

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("b"));
    await outbox.flush();

    const [failed, ...rest] = outbox.getSnapshot();

    expect(rest).toEqual([]);
    expect(failed?.id).toBe("a");
    expect(failed?.status).toBe("failed");
    expect(failed?.error).toBeTruthy();
  });

  test("retry sends a failed write again, discard drops it", async () => {
    let refuse = true;
    const { outbox } = setup(() =>
      refuse ? Promise.reject(trpcError("CONFLICT")) : Promise.resolve(),
    );

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("b"));
    await outbox.flush();
    expect(outbox.getSnapshot().every((e) => e.status === "failed")).toBe(true);

    refuse = false;
    await outbox.retry("a");
    expect(outbox.getSnapshot().map((e) => e.id)).toEqual(["b"]);

    await outbox.discard("b");
    expect(outbox.getSnapshot()).toEqual([]);
  });

  test("restores what an earlier run left behind", async () => {
    const left: OutboxEntry[] = [
      {
        id: "a",
        kind: OutboxKind.TRANSACTION,
        input: expense("a"),
        status: "pending",
        error: null,
        queuedAt: "2026-12-04T12:00:00.000Z",
      },
    ];
    const sent: string[] = [];
    const { outbox } = setup(
      (entry) => {
        sent.push(entry.id);
        return Promise.resolve();
      },
      { [OUTBOX_STORAGE_KEY]: JSON.stringify(left) },
    );

    await outbox.load();
    expect(outbox.getSnapshot().map((e) => e.id)).toEqual(["a"]);

    await outbox.flush();
    expect(sent).toEqual(["a"]);
  });

  test("one flush at a time", async () => {
    let release: () => void = () => undefined;
    let calls = 0;
    const { outbox } = setup(() => {
      calls += 1;
      return new Promise<void>((resolve) => {
        release = resolve;
      });
    });

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    const first = outbox.flush();
    const second = outbox.flush();

    expect(second).toBe(first);
    await Promise.resolve();
    await Promise.resolve();
    release();
    await first;
    expect(calls).toBe(1);
  });

  test("tells subscribers when the queue moves", async () => {
    const { outbox } = setup(() => Promise.resolve());
    let notified = 0;
    const unsubscribe = outbox.subscribe(() => {
      notified += 1;
    });

    await outbox.enqueue(OutboxKind.TRANSACTION, expense("a"));
    unsubscribe();
    await outbox.enqueue(OutboxKind.TRANSACTION, expense("b"));

    expect(notified).toBeGreaterThan(0);
    const seen = notified;
    await outbox.flush();
    expect(notified).toBe(seen);
  });
});
