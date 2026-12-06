import { useTranslate } from "@budget-manager/i18n/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@budget-manager/ui/components/dialog";
import { useRef, type ReactNode } from "react";

import { NAV_SHORTCUTS, type NavShortcutKey } from "./shortcuts";

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-7 items-center justify-center rounded-md border border-border bg-muted px-1.5 py-0.5 font-sans text-xs font-semibold">
      {children}
    </kbd>
  );
}

function Row({ keys, label }: { keys: ReactNode; label: string }) {
  return (
    <li className="flex items-center justify-between gap-4 py-2">
      <span>{label}</span>
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {keys}
      </span>
    </li>
  );
}

export function ShortcutsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslate();
  const popupRef = useRef<HTMLDivElement>(null);
  const mod =
    typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform)
      ? "⌘"
      : "Ctrl";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={popupRef} initialFocus={popupRef}>
        <DialogHeader>
          <DialogTitle>{t("shortcuts.title")}</DialogTitle>
          <DialogDescription>{t("shortcuts.description")}</DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-border">
          <Row
            label={t("shortcuts.search")}
            keys={
              <>
                <Kbd>{mod}</Kbd>
                <Kbd>K</Kbd>
                {t("shortcuts.or")}
                <Kbd>/</Kbd>
              </>
            }
          />
          <Row label={t("shortcuts.create")} keys={<Kbd>N</Kbd>} />
          {(Object.keys(NAV_SHORTCUTS) as NavShortcutKey[]).map((key) => {
            const link = NAV_SHORTCUTS[key];

            return (
              <Row
                key={key}
                label={t("shortcuts.go", { page: t(link.label) })}
                keys={
                  <>
                    <Kbd>G</Kbd>
                    {t("shortcuts.then")}
                    <Kbd>{key.toUpperCase()}</Kbd>
                  </>
                }
              />
            );
          })}
          <Row label={t("shortcuts.help")} keys={<Kbd>?</Kbd>} />
        </ul>
      </DialogContent>
    </Dialog>
  );
}
