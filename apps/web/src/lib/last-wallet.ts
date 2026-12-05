const KEY = "kivo-last-wallet";

export function readLastWalletId() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberLastWalletId(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    return;
  }
}
