export const READ_SCOPE = "kivo:read";
export const WRITE_SCOPE = "kivo:write";

export type OAuthConsent = {
  id: string;
  clientId: string;
  scopes: string[];
  createdAt: string | Date;
};

export function clientHost(clientId: string) {
  try {
    return new URL(clientId).host;
  } catch {
    return clientId;
  }
}
