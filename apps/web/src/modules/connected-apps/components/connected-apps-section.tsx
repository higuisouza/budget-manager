import { runAuthAction } from "@budget-manager/client";
import { useApiMutation } from "@budget-manager/client/react";
import { formatDate } from "@budget-manager/i18n";
import { useI18n } from "@budget-manager/i18n/react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@budget-manager/ui/components/alert-dialog";
import { Button } from "@budget-manager/ui/components/button";
import { Skeleton } from "@budget-manager/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { authClient } from "@/lib/auth-client";
import { SettingsSection } from "@/modules/settings/components/settings-section";

import { WRITE_SCOPE, clientHost } from "./oauth-scopes";

const CONSENTS_KEY = ["oauth", "consents"] as const;

type Consent = {
  id: string;
  clientId: string;
  scopes: string[];
  createdAt: string | Date;
};

function useConsentsQuery() {
  return useQuery({
    queryKey: CONSENTS_KEY,
    queryFn: async () =>
      (await runAuthAction(authClient.oauth2.getConsents())) as Consent[],
  });
}

function useClientName(clientId: string) {
  return useQuery({
    queryKey: ["oauth", "public-client", clientId],
    retry: false,
    queryFn: () =>
      runAuthAction(authClient.oauth2.publicClient({ query: { client_id: clientId } })),
    select: (client) => client.client_name,
  });
}

function useDisconnectMutation(successMessage: string) {
  return useApiMutation<void, { id: string }>({
    mutationFn: async ({ id }) => {
      await runAuthAction(authClient.oauth2.deleteConsent({ id }));
    },
    successMessage,
    invalidateQueries: { queryKey: CONSENTS_KEY },
  });
}

function ConnectedAppRow({ consent }: { consent: Consent }) {
  const { t, locale } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const nameQuery = useClientName(consent.clientId);
  const disconnect = useDisconnectMutation(t("connectedApps.disconnected"));
  const name = nameQuery.data ?? clientHost(consent.clientId);
  const access = consent.scopes.includes(WRITE_SCOPE)
    ? t("connectedApps.readWrite")
    : t("connectedApps.readOnly");

  return (
    <li className="flex items-center justify-between gap-4 py-3" data-list-row>
      <div className="min-w-0">
        <p className="truncate font-semibold">{name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {access} ·{" "}
          {t("connectedApps.connectedOn", {
            date: formatDate(locale, new Date(consent.createdAt), "day"),
          })}
        </p>
      </div>
      <Button
        variant="destructive"
        size="sm"
        onClick={() => setConfirming(true)}
      >
        {t("connectedApps.disconnect")}
      </Button>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("connectedApps.disconnectTitle", { client: name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("connectedApps.disconnectDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={disconnect.isPending}
              onClick={() =>
                disconnect.mutate(
                  { id: consent.id },
                  { onSuccess: () => setConfirming(false) },
                )
              }
            >
              {t("connectedApps.disconnect")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

export function ConnectedAppsSection() {
  const { t } = useI18n();
  const consentsQuery = useConsentsQuery();

  return (
    <SettingsSection
      title={t("connectedApps.title")}
      description={t("connectedApps.description")}
    >
      {consentsQuery.isPending ? (
        <Skeleton className="h-16 w-full" />
      ) : consentsQuery.data?.length ? (
        <ul className="divide-y divide-border" data-list-table>
          {consentsQuery.data.map((consent) => (
            <ConnectedAppRow key={consent.id} consent={consent} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t("connectedApps.empty")}
        </p>
      )}
    </SettingsSection>
  );
}
