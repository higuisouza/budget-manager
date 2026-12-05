import type { MessageKey } from "@budget-manager/i18n";

export type QuickPanel = "search" | "create" | "help";

export const NAV_SHORTCUTS = {
  d: { to: "/dashboard", label: "nav.dashboard" },
  t: { to: "/transaction", label: "nav.transactions" },
  b: { to: "/budget", label: "nav.budgets" },
  w: { to: "/wallet", label: "nav.wallets" },
  c: { to: "/credit-card", label: "nav.creditCards" },
  k: { to: "/category", label: "nav.categories" },
} as const satisfies Record<string, { to: string; label: MessageKey }>;

export type NavShortcutKey = keyof typeof NAV_SHORTCUTS;

export function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;

  return (
    target.isContentEditable ||
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.closest("[role=combobox],[role=listbox]") !== null
  );
}

export function isModalOpen() {
  return (
    document.querySelector("[role=dialog],[role=alertdialog]") !== null
  );
}

export type ShortcutAction =
  | { type: "panel"; panel: QuickPanel }
  | { type: "go"; to: string }
  | { type: "leader" };

export function shortcutFor(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey">,
  leader: boolean,
): ShortcutAction | null {
  const key = event.key.toLowerCase();

  if ((event.metaKey || event.ctrlKey) && !event.altKey && key === "k") {
    return { type: "panel", panel: "search" };
  }

  if (event.metaKey || event.ctrlKey || event.altKey) return null;

  if (leader) {
    return key in NAV_SHORTCUTS
      ? { type: "go", to: NAV_SHORTCUTS[key as NavShortcutKey].to }
      : null;
  }

  if (event.key === "/") return { type: "panel", panel: "search" };
  if (event.key === "?") return { type: "panel", panel: "help" };
  if (key === "n" && !event.shiftKey) return { type: "panel", panel: "create" };
  if (key === "g" && !event.shiftKey) return { type: "leader" };

  return null;
}
