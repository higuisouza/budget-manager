export const READ_SCOPE = "kivo:read";
export const WRITE_SCOPE = "kivo:write";

const PROFILE_SCOPES = ["profile", "email"];

export const SCOPE_SUMMARIES = {
  read: {
    key: "read",
    title: "oauth.consent.scope.read.title",
    description: "oauth.consent.scope.read.description",
  },
  write: {
    key: "write",
    title: "oauth.consent.scope.write.title",
    description: "oauth.consent.scope.write.description",
  },
  profile: {
    key: "profile",
    title: "oauth.consent.scope.profile.title",
    description: "oauth.consent.scope.profile.description",
  },
} as const;

export type ScopeSummary = (typeof SCOPE_SUMMARIES)[keyof typeof SCOPE_SUMMARIES];

export function parseScopes(value: string | null | undefined) {
  return (value ?? "").split(" ").filter(Boolean);
}

export function summarizeScopes(scopes: readonly string[]): ScopeSummary[] {
  const summaries: ScopeSummary[] = [];

  if (scopes.includes(READ_SCOPE) || scopes.includes(WRITE_SCOPE)) {
    summaries.push(SCOPE_SUMMARIES.read);
  }

  if (scopes.includes(WRITE_SCOPE)) {
    summaries.push(SCOPE_SUMMARIES.write);
  }

  if (scopes.some((scope) => PROFILE_SCOPES.includes(scope))) {
    summaries.push(SCOPE_SUMMARIES.profile);
  }

  return summaries;
}

export function clientHost(clientId: string) {
  try {
    return new URL(clientId).host;
  } catch {
    return clientId;
  }
}
