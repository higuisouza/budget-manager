import type { MessageKey } from "@budget-manager/i18n";
import { useTranslate } from "@budget-manager/i18n/react";
import {
  DatabaseIcon,
  type Icon as PhosphorIcon,
  LockKeyIcon,
  PlugsConnectedIcon,
  SlidersHorizontalIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export const SETTINGS_SECTIONS = [
  { to: "/settings/profile", label: "settings.nav.profile", icon: UserCircleIcon },
  { to: "/settings/security", label: "settings.nav.security", icon: LockKeyIcon },
  {
    to: "/settings/preferences",
    label: "settings.nav.preferences",
    icon: SlidersHorizontalIcon,
  },
  {
    to: "/settings/connected-apps",
    label: "settings.nav.connectedApps",
    icon: PlugsConnectedIcon,
  },
  { to: "/settings/data", label: "settings.nav.data", icon: DatabaseIcon },
] as const satisfies readonly {
  to: string;
  label: MessageKey;
  icon: PhosphorIcon;
}[];

const LINK_CLASS =
  "flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap text-content-secondary transition-colors hover:bg-accent hover:text-foreground lg:h-11 lg:gap-3 lg:text-base";

const LINK_ACTIVE_CLASS =
  "bg-secondary font-semibold text-secondary-foreground hover:bg-secondary hover:text-secondary-foreground";

export function SettingsNav() {
  const t = useTranslate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    navRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label={t("settings.nav.label")}
      className="-mx-4 overflow-x-auto [scrollbar-width:none] px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:overflow-visible lg:px-0"
    >
      <ul className="flex gap-1 lg:flex-col">
        {SETTINGS_SECTIONS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className={LINK_CLASS}
              activeProps={{ className: LINK_ACTIVE_CLASS }}
            >
              <Icon aria-hidden className="size-4 shrink-0 lg:size-5" />
              {t(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
