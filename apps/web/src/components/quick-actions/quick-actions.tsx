import type { TransactionRow } from "@budget-manager/client";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useNavigate } from "@tanstack/react-router";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { CreateTransactionDialog } from "@/modules/transaction/components/create-transaction-dialog";
import { TransactionDetailDialog } from "@/modules/transaction/components/transaction-detail-dialog";

import { QuickSearchDialog } from "./quick-search-dialog";
import {
  isModalOpen,
  isTypingTarget,
  type QuickPanel,
  shortcutFor,
} from "./shortcuts";
import { ShortcutsDialog } from "./shortcuts-dialog";

const LEADER_TIMEOUT_MS = 1500;

const QuickActionsContext = createContext<(panel: QuickPanel) => void>(
  () => undefined,
);

export function QuickActionsProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [panel, setPanel] = useState<QuickPanel | null>(null);
  const [selected, setSelected] = useState<TransactionRow | null>(null);
  const leaderUntil = useRef(0);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return;

      const withModifier = event.metaKey || event.ctrlKey;

      if (!withModifier && (isTypingTarget(event.target) || isModalOpen())) {
        return;
      }

      const leader = leaderUntil.current > Date.now();
      leaderUntil.current = 0;

      const action = shortcutFor(event, leader);

      if (!action) return;

      if (action.type === "panel" && withModifier && isModalOpen()) return;

      event.preventDefault();

      if (action.type === "leader") {
        leaderUntil.current = Date.now() + LEADER_TIMEOUT_MS;
      } else if (action.type === "go") {
        void navigate({ to: action.to });
      } else {
        setPanel(action.panel);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  const close = (next: boolean) => {
    if (!next) setPanel(null);
  };

  return (
    <QuickActionsContext.Provider value={setPanel}>
      {children}
      {panel === "search" && (
        <QuickSearchDialog
          open
          onOpenChange={close}
          onSelect={(transaction) => {
            setPanel(null);
            setSelected(transaction);
          }}
        />
      )}
      <CreateTransactionDialog
        open={panel === "create"}
        onOpenChange={close}
      />
      <ShortcutsDialog open={panel === "help"} onOpenChange={close} />
      {selected && (
        <TransactionDetailDialog
          key={selected.id}
          transaction={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </QuickActionsContext.Provider>
  );
}

export function SearchButton({ className }: { className?: string }) {
  const t = useTranslate();
  const open = useContext(QuickActionsContext);

  return (
    <Button
      variant="outline"
      className={className}
      onClick={() => open("search")}
    >
      <MagnifyingGlassIcon aria-hidden className="size-5" />
      {t("quickSearch.trigger")}
    </Button>
  );
}

export function SearchIconButton() {
  const t = useTranslate();
  const open = useContext(QuickActionsContext);

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("quickSearch.trigger")}
      onClick={() => open("search")}
    >
      <MagnifyingGlassIcon aria-hidden className="size-5" />
    </Button>
  );
}
