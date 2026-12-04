import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { RouteError } from "@/components/route-error";
import { getCachedSession } from "@/lib/session";
import OAuthConsentPage from "@/modules/connected-apps/pages/oauth-consent.page";

const ConsentSearchSchema = z.looseObject({
  client_id: z.string().optional(),
  scope: z.string().optional(),
});

export const Route = createFileRoute("/oauth/consent")({
  component: RouteComponent,
  errorComponent: RouteError,
  validateSearch: ConsentSearchSchema,
  beforeLoad: async ({ location }) => {
    const session = await getCachedSession();

    if (!session.data) {
      throw redirect({ href: `/login${location.searchStr}` });
    }
  },
});

function RouteComponent() {
  const search = Route.useSearch();

  return <OAuthConsentPage search={search} />;
}
