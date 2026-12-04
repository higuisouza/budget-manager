import { runAuthAction } from "@budget-manager/client";
import { useApiMutation } from "@budget-manager/client/react";
import { useTranslate } from "@budget-manager/i18n/react";
import { Button } from "@budget-manager/ui/components/button";
import { Checkbox } from "@budget-manager/ui/components/checkbox";
import { Label } from "@budget-manager/ui/components/label";
import { Skeleton } from "@budget-manager/ui/components/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { KivoLogo } from "@/components/logo";
import { authClient } from "@/lib/auth-client";

import {
  READ_SCOPE,
  WRITE_SCOPE,
  clientHost,
  parseScopes,
  summarizeScopes,
} from "../components/oauth-scopes";

type ConsentSearch = { client_id?: string; scope?: string };

function useOAuthClient(clientId: string | undefined) {
  return useQuery({
    queryKey: ["oauth", "public-client", clientId],
    enabled: Boolean(clientId),
    retry: false,
    queryFn: () =>
      runAuthAction(
        authClient.oauth2.publicClient({ query: { client_id: clientId ?? "" } }),
      ),
  });
}

function useConsentMutation() {
  return useApiMutation<{ url?: string }, { accept: boolean; scope?: string }>({
    mutationFn: (values) => runAuthAction(authClient.oauth2.consent(values)),
    onSuccess: (data) => {
      if (data.url) {
        window.location.assign(data.url);
      }
    },
  });
}

function ConsentCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 dark:border-transparent">
        <KivoLogo className="mx-auto mb-6 h-10" />
        {children}
      </div>
    </div>
  );
}

export default function OAuthConsentPage({ search }: { search: ConsentSearch }) {
  const t = useTranslate();
  const writeId = useId();
  const { data: session } = authClient.useSession();
  const clientQuery = useOAuthClient(search.client_id);
  const consentMutation = useConsentMutation();
  const requested = parseScopes(search.scope);
  const wantsWrite = requested.includes(WRITE_SCOPE);
  const [allowWrite, setAllowWrite] = useState(true);

  if (!search.client_id || clientQuery.isError) {
    return (
      <ConsentCard>
        <h1 className="text-center text-2xl font-bold tracking-[-0.03em]">
          {t("oauth.consent.invalid.title")}
        </h1>
        <p className="mt-3 text-center text-content-secondary">
          {t("oauth.consent.invalid.description")}
        </p>
      </ConsentCard>
    );
  }

  if (clientQuery.isPending) {
    return (
      <ConsentCard>
        <div role="status" aria-label={t("oauth.consent.pageTitle")}>
          <Skeleton className="h-64 w-full" />
        </div>
      </ConsentCard>
    );
  }

  const client = clientQuery.data;
  const clientName = client.client_name ?? t("mcp.unknownClient");
  const granted =
    wantsWrite && !allowWrite
      ? requested.filter((scope) => scope !== WRITE_SCOPE)
      : requested;
  const summaries = summarizeScopes(requested.length ? requested : [READ_SCOPE]);

  return (
    <ConsentCard>
      <div className="flex flex-col items-center gap-3 text-center">
        {client.logo_uri ? (
          <img
            src={client.logo_uri}
            alt=""
            className="size-12 rounded-full border border-border object-cover"
          />
        ) : null}
        <h1 className="text-2xl font-bold tracking-[-0.03em]">
          {t("oauth.consent.title", { client: clientName })}
        </h1>
        <p className="text-content-secondary">
          {t("oauth.consent.description", { client: clientName })}
        </p>
        <p className="text-sm text-muted-foreground">
          {t("oauth.consent.clientId", { host: clientHost(client.client_id) })}
        </p>
      </div>

      <div className="mt-6">
        <p className="text-xs font-semibold tracking-[0.02em] text-muted-foreground uppercase">
          {t("oauth.consent.permissions")}
        </p>
        <ul className="mt-3 flex flex-col gap-3">
          {summaries.map((summary) =>
            summary.key === "write" ? (
              <li
                key={summary.key}
                className="flex items-start gap-3 rounded-lg bg-muted px-4 py-3"
              >
                <Checkbox
                  id={writeId}
                  className="mt-1"
                  checked={allowWrite}
                  onCheckedChange={(checked) => setAllowWrite(checked)}
                />
                <div className={allowWrite ? undefined : "opacity-60"}>
                  <Label htmlFor={writeId} className="font-semibold">
                    {t("oauth.consent.allowWrite")}
                  </Label>
                  <p className="text-sm text-content-secondary">
                    {t(summary.description)}
                  </p>
                </div>
              </li>
            ) : (
              <li key={summary.key} className="rounded-lg bg-muted px-4 py-3">
                <p className="font-semibold">{t(summary.title)}</p>
                <p className="text-sm text-content-secondary">
                  {t(summary.description)}
                </p>
              </li>
            ),
          )}
        </ul>
      </div>

      {session ? (
        <p className="mt-6 text-center text-sm text-muted-foreground">
          {t("oauth.consent.signedInAs", { email: session.user.email })}
        </p>
      ) : null}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row-reverse">
        <Button
          className="flex-1"
          disabled={consentMutation.isPending}
          onClick={() =>
            consentMutation.mutate({ accept: true, scope: granted.join(" ") })
          }
        >
          {t("oauth.consent.allow")}
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          disabled={consentMutation.isPending}
          onClick={() => consentMutation.mutate({ accept: false })}
        >
          {t("oauth.consent.deny")}
        </Button>
      </div>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        {t("oauth.consent.revokeHint")}
      </p>
    </ConsentCard>
  );
}
