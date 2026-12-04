import { t } from "@budget-manager/i18n";
import { onlineManager, type UseMutationResult } from "@tanstack/react-query";
import { useCallback, useSyncExternalStore } from "react";

import {
  classifySyncError,
  type OutboxEntry,
  type OutboxInputs,
  type OutboxKind,
} from "./outbox";
import { newClientId, outbox, toast } from "./runtime";

export type QueuedResult = { queued: true };

export function useQueueableCreate<K extends OutboxKind, TData>(
  kind: K,
  mutation: UseMutationResult<TData, unknown, OutboxInputs[K] & { id?: string }>,
) {
  const { mutateAsync } = mutation;

  const queueableMutateAsync = useCallback(
    async (input: OutboxInputs[K]): Promise<TData | QueuedResult> => {
      const queue = outbox();
      const id = newClientId();

      if (!queue || !id) {
        return await mutateAsync(input);
      }

      const named = { ...input, id };

      async function park() {
        await queue?.enqueue(kind, named);
        toast().success(t("offline.toast.queued"));

        return { queued: true } as const;
      }

      if (!onlineManager.isOnline()) {
        return await park();
      }

      try {
        return await mutateAsync(named);
      } catch (error) {
        if (classifySyncError(error) === "retry") {
          return await park();
        }

        throw error;
      }
    },
    [kind, mutateAsync],
  );

  return { ...mutation, mutateAsync: queueableMutateAsync };
}

const NO_ENTRIES: readonly OutboxEntry[] = [];
const noop = () => () => undefined;

export function useOutbox() {
  const queue = outbox();
  const entries = useSyncExternalStore(
    queue?.subscribe ?? noop,
    queue?.getSnapshot ?? (() => NO_ENTRIES),
  );

  return {
    entries,
    pending: entries.filter((entry) => entry.status === "pending"),
    failed: entries.filter((entry) => entry.status === "failed"),
    retry: (id: string) => void queue?.retry(id),
    discard: (id: string) => void queue?.discard(id),
    clear: () => queue?.clear() ?? Promise.resolve(),
  };
}

export function useIsOnline() {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  );
}
