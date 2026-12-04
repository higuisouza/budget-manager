import type { Db } from "@budget-manager/db";
import {
  oauthClient,
  oauthConsent,
  user,
} from "@budget-manager/db/schema/auth";
import { and, eq } from "drizzle-orm";

export class McpAccessRepository {
  constructor(private readonly db: Db) {}

  async findUser(userId: string) {
    const rows = await this.db
      .select()
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    return rows[0] ?? null;
  }

  async findGrant({ userId, clientId }: { userId: string; clientId: string }) {
    const rows = await this.db
      .select({
        consentId: oauthConsent.id,
        scopes: oauthConsent.scopes,
        clientName: oauthClient.name,
        clientDisabled: oauthClient.disabled,
      })
      .from(oauthConsent)
      .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
      .where(
        and(
          eq(oauthConsent.userId, userId),
          eq(oauthConsent.clientId, clientId),
        ),
      )
      .limit(1);

    return rows[0] ?? null;
  }
}
