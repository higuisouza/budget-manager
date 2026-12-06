import {
  WRITE_SCOPE,
  clientHost,
  runAuthAction,
  type OAuthConsent,
} from "@budget-manager/client";
import { useApiMutation } from "@budget-manager/client/react";
import { formatDate } from "@budget-manager/i18n";
import { useI18n } from "@budget-manager/i18n/react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { ConfirmSheet } from "@/components/ui/confirm-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { authClient } from "@/lib/auth-client";
import { SettingsSection } from "@/modules/settings/components/settings-section";
import { SPACING } from "@/theme/tokens";

const CONSENTS_KEY = ["oauth", "consents"] as const;

function useConsentsQuery() {
  return useQuery({
    queryKey: CONSENTS_KEY,
    queryFn: () =>
      runAuthAction(
        authClient.$fetch<OAuthConsent[]>("/oauth2/get-consents", {
          method: "GET",
        }),
      ),
  });
}

function useClientName(clientId: string) {
  return useQuery({
    queryKey: ["oauth", "public-client", clientId],
    retry: false,
    queryFn: () =>
      runAuthAction(
        authClient.$fetch<{ client_name?: string }>("/oauth2/public-client", {
          method: "GET",
          query: { client_id: clientId },
        }),
      ),
    select: (client) => client.client_name,
  });
}

function useDisconnectMutation(successMessage: string) {
  return useApiMutation<void, { id: string }>({
    mutationFn: async ({ id }) => {
      await runAuthAction(
        authClient.$fetch("/oauth2/delete-consent", {
          method: "POST",
          body: { id },
        }),
      );
    },
    successMessage,
    invalidateQueries: { queryKey: CONSENTS_KEY },
  });
}

function ConnectedAppRow({ consent }: { consent: OAuthConsent }) {
  const { t, locale } = useI18n();
  const [confirming, setConfirming] = useState(false);
  const nameQuery = useClientName(consent.clientId);
  const disconnect = useDisconnectMutation(t("connectedApps.disconnected"));
  const name = nameQuery.data ?? clientHost(consent.clientId);
  const access = consent.scopes.includes(WRITE_SCOPE)
    ? t("connectedApps.readWrite")
    : t("connectedApps.readOnly");

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: SPACING.md,
        paddingVertical: SPACING.sm,
      }}
    >
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text variant="bodySemibold" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="meta" tone="muted" numberOfLines={1}>
          {`${access} · ${t("connectedApps.connectedOn", {
            date: formatDate(locale, new Date(consent.createdAt), "day"),
          })}`}
        </Text>
      </View>
      <Button
        variant="destructive"
        size="sm"
        label={t("connectedApps.disconnect")}
        onPress={() => setConfirming(true)}
      />

      <ConfirmSheet
        open={confirming}
        onOpenChange={setConfirming}
        title={t("connectedApps.disconnectTitle", { client: name })}
        description={t("connectedApps.disconnectDescription")}
        confirmLabel={t("connectedApps.disconnect")}
        isPending={disconnect.isPending}
        onConfirm={() =>
          disconnect.mutate(
            { id: consent.id },
            { onSuccess: () => setConfirming(false) },
          )
        }
      />
    </View>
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
        <Skeleton height={56} />
      ) : consentsQuery.data?.length ? (
        <View>
          {consentsQuery.data.map((consent) => (
            <ConnectedAppRow key={consent.id} consent={consent} />
          ))}
        </View>
      ) : (
        <Text variant="meta" tone="muted">
          {t("connectedApps.empty")}
        </Text>
      )}
    </SettingsSection>
  );
}
