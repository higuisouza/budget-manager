import type { MessageTable } from "./table";

export const offline = {
  "offline.toast.queued": {
    en: "Saved on this phone. It will sync when you're back online.",
    "pt-BR": "Salvo neste celular. Será sincronizado quando você voltar a ficar online.",
  },
  "offline.toast.needsConnection": {
    en: "You're offline. This needs a connection.",
    "pt-BR": "Você está offline. Isto precisa de conexão.",
  },
  "offline.banner.offline": {
    en: "You're offline. Showing saved data.",
    "pt-BR": "Você está offline. Mostrando dados salvos.",
  },
  "offline.banner.waiting": {
    en: "{count} change(s) waiting to sync",
    "pt-BR": "{count} alteração(ões) aguardando sincronização",
  },
  "offline.banner.syncing": {
    en: "Syncing {count} change(s)…",
    "pt-BR": "Sincronizando {count} alteração(ões)…",
  },
  "offline.banner.failed": {
    en: "{count} change(s) couldn't sync",
    "pt-BR": "{count} alteração(ões) não sincronizaram",
  },
  "offline.banner.review": { en: "Review", "pt-BR": "Revisar" },
  "offline.sheet.title": {
    en: "Changes on this phone",
    "pt-BR": "Alterações neste celular",
  },
  "offline.sheet.description": {
    en: "These were recorded without a connection. Waiting ones sync on their own once you're back online.",
    "pt-BR":
      "Estas foram registradas sem conexão. As que estão aguardando sincronizam sozinhas quando você voltar a ficar online.",
  },
  "offline.status.pending": {
    en: "Waiting to sync",
    "pt-BR": "Aguardando sincronização",
  },
  "offline.status.failed": { en: "Couldn't sync", "pt-BR": "Não sincronizou" },
  "offline.action.discard": { en: "Discard", "pt-BR": "Descartar" },
  "offline.discard.title": {
    en: "Discard this change?",
    "pt-BR": "Descartar esta alteração?",
  },
  "offline.discard.description": {
    en: "It was never saved to your account, so it will be gone for good.",
    "pt-BR": "Ela nunca foi salva na sua conta, então será perdida de vez.",
  },
  "offline.signOut.title": {
    en: "Sign out with unsynced changes?",
    "pt-BR": "Sair com alterações não sincronizadas?",
  },
  "offline.signOut.description": {
    en: "{count} change(s) on this phone haven't reached your account yet and will be lost if you sign out.",
    "pt-BR":
      "{count} alteração(ões) neste celular ainda não chegaram à sua conta e serão perdidas se você sair.",
  },
} as const satisfies MessageTable;
