import type { MessageTable } from "./table";

export const quickActions = {
  "quickSearch.trigger": { en: "Search", "pt-BR": "Buscar" },
  "quickSearch.title": {
    en: "Search transactions",
    "pt-BR": "Buscar transações",
  },
  "quickSearch.description": {
    en: "Every date, newest first.",
    "pt-BR": "Todas as datas, das mais recentes primeiro.",
  },
  "quickSearch.label": {
    en: "Search by description or note",
    "pt-BR": "Buscar por descrição ou nota",
  },
  "quickSearch.hint": {
    en: "Type at least {min} characters.",
    "pt-BR": "Digite pelo menos {min} caracteres.",
  },
  "quickSearch.empty": {
    en: "No transactions match.",
    "pt-BR": "Nenhuma transação encontrada.",
  },
  "quickSearch.more": {
    en: "Showing the {shown} newest of {total}. Keep typing to narrow it down.",
    "pt-BR": "Mostrando as {shown} mais recentes de {total}. Continue digitando para refinar.",
  },
  "shortcuts.title": { en: "Keyboard shortcuts", "pt-BR": "Atalhos de teclado" },
  "shortcuts.description": {
    en: "They work anywhere outside a text field.",
    "pt-BR": "Funcionam em qualquer lugar fora de um campo de texto.",
  },
  "shortcuts.search": {
    en: "Search transactions",
    "pt-BR": "Buscar transações",
  },
  "shortcuts.create": { en: "New transaction", "pt-BR": "Nova transação" },
  "shortcuts.help": { en: "Show this list", "pt-BR": "Mostrar esta lista" },
  "shortcuts.go": { en: "Go to {page}", "pt-BR": "Ir para {page}" },
  "shortcuts.or": { en: "or", "pt-BR": "ou" },
  "shortcuts.then": { en: "then", "pt-BR": "depois" },
} as const satisfies MessageTable;
