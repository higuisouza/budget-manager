import { authClient } from "@/lib/auth-client";
import { PageHeader } from "@/components/page-header";
import { useTranslate } from "@budget-manager/i18n/react";
import { buttonVariants } from "@budget-manager/ui/components/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@budget-manager/ui/components/empty";
import { Skeleton } from "@budget-manager/ui/components/skeleton";
import { Link, Outlet } from "@tanstack/react-router";
import { SettingsNav } from "../components/settings-nav";

export default function SettingsLayoutPage() {
  const t = useTranslate();
  const { data: session, isPending } = authClient.useSession();

  return (
    <div className="pb-8">
      <PageHeader
        title={t("settings.title")}
        description={t("settings.description")}
      />

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="min-w-0 lg:sticky lg:top-6">
          <SettingsNav />
        </div>

        <div className="min-w-0 max-w-2xl">
          {isPending ? (
            <div
              role="status"
              aria-label={t("settings.loading")}
              className="flex flex-col gap-6"
            >
              {[0, 1].map((key) => (
                <Skeleton key={key} className="h-52 w-full" />
              ))}
            </div>
          ) : session ? (
            <Outlet />
          ) : (
            <Empty className="border">
              <EmptyHeader>
                <EmptyTitle>{t("auth.sessionExpired")}</EmptyTitle>
                <EmptyDescription>
                  {t("auth.signInAgainToManageSettings")}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Link to="/login" className={buttonVariants()}>
                  {t("nav.signIn")}
                </Link>
              </EmptyContent>
            </Empty>
          )}
        </div>
      </div>
    </div>
  );
}
