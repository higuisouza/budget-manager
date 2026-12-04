import type { MessageTable } from "./table";

export const mcp = {
  "mcp.unknownClient": { en: "An AI app", "pt-BR": "Um app de IA" },

  "mcp.confirm.field": {
    en: "Yes, delete it",
    "pt-BR": "Sim, excluir",
  },
  "mcp.confirm.deleteTransaction": {
    en: '{client} wants to permanently delete the transaction "{name}" ({amount}, {date}). This cannot be undone.',
    "pt-BR":
      '{client} quer excluir permanentemente a transação "{name}" ({amount}, {date}). Isso não pode ser desfeito.',
  },
  "mcp.confirm.deleteTransfer": {
    en: "{client} wants to permanently delete the transfer of {amount} on {date}. This cannot be undone.",
    "pt-BR":
      "{client} quer excluir permanentemente a transferência de {amount} em {date}. Isso não pode ser desfeito.",
  },
  "mcp.confirm.deleteSeries": {
    en: '{client} wants to delete the series "{name}" and its upcoming unpaid transactions. Paid and past transactions are kept.',
    "pt-BR":
      '{client} quer excluir a série "{name}" e as próximas transações não pagas dela. Transações pagas e passadas são mantidas.',
  },
  "mcp.confirm.deleteWallet": {
    en: '{client} wants to permanently delete the wallet "{name}". This cannot be undone.',
    "pt-BR":
      '{client} quer excluir permanentemente a carteira "{name}". Isso não pode ser desfeito.',
  },
  "mcp.confirm.deleteCategory": {
    en: '{client} wants to permanently delete the category "{name}". This cannot be undone.',
    "pt-BR":
      '{client} quer excluir permanentemente a categoria "{name}". Isso não pode ser desfeito.',
  },
  "mcp.confirm.deleteCreditCard": {
    en: '{client} wants to permanently delete the card "{name}". This cannot be undone.',
    "pt-BR":
      '{client} quer excluir permanentemente o cartão "{name}". Isso não pode ser desfeito.',
  },
  "mcp.confirm.deleteBudget": {
    en: '{client} wants to delete the budget for "{name}" and its upcoming months. Past months are kept.',
    "pt-BR":
      '{client} quer excluir o orçamento de "{name}" e os próximos meses dele. Meses passados são mantidos.',
  },

  "mcp.result.cancelled": {
    en: "Nothing was deleted: the user did not confirm.",
    "pt-BR": "Nada foi excluído: o usuário não confirmou.",
  },
  "mcp.result.confirmationUnsupported": {
    en: "Nothing was deleted: this app cannot ask the user for confirmation, so Kivo does not allow deletes from it. The user can delete it in the Kivo app.",
    "pt-BR":
      "Nada foi excluído: este app não consegue pedir confirmação ao usuário, então o Kivo não permite exclusões por ele. O usuário pode excluir no app do Kivo.",
  },
  "mcp.result.writeScopeRequired": {
    en: "This app has read-only access. Reconnect it and allow changes to use this tool.",
    "pt-BR":
      "Este app tem acesso somente leitura. Reconecte-o e permita alterações para usar esta ferramenta.",
  },

  "oauth.consent.pageTitle": { en: "Connect an app", "pt-BR": "Conectar um app" },
  "oauth.consent.title": {
    en: "Connect {client} to Kivo",
    "pt-BR": "Conectar {client} ao Kivo",
  },
  "oauth.consent.description": {
    en: "{client} is asking for access to your Kivo account. Only allow apps you trust.",
    "pt-BR":
      "{client} está pedindo acesso à sua conta do Kivo. Só permita apps em que você confia.",
  },
  "oauth.consent.clientId": {
    en: "Identified as {host}",
    "pt-BR": "Identificado como {host}",
  },
  "oauth.consent.signedInAs": {
    en: "Signed in as {email}",
    "pt-BR": "Conectado como {email}",
  },
  "oauth.consent.permissions": {
    en: "It will be able to",
    "pt-BR": "Ele poderá",
  },
  "oauth.consent.scope.read.title": {
    en: "See your finances",
    "pt-BR": "Ver suas finanças",
  },
  "oauth.consent.scope.read.description": {
    en: "Wallets, cards, statements, transactions, categories and budgets.",
    "pt-BR": "Carteiras, cartões, faturas, transações, categorias e orçamentos.",
  },
  "oauth.consent.scope.write.title": {
    en: "Make changes",
    "pt-BR": "Fazer alterações",
  },
  "oauth.consent.scope.write.description": {
    en: "Record and edit transactions, and manage wallets, cards, categories and budgets. Every delete asks you to confirm first.",
    "pt-BR":
      "Registrar e editar transações, e gerenciar carteiras, cartões, categorias e orçamentos. Toda exclusão pede sua confirmação antes.",
  },
  "oauth.consent.scope.profile.title": {
    en: "Know who you are",
    "pt-BR": "Saber quem você é",
  },
  "oauth.consent.scope.profile.description": {
    en: "Your name and email address.",
    "pt-BR": "Seu nome e endereço de e-mail.",
  },
  "oauth.consent.allowWrite": {
    en: "Allow changes",
    "pt-BR": "Permitir alterações",
  },
  "oauth.consent.allow": { en: "Allow access", "pt-BR": "Permitir acesso" },
  "oauth.consent.deny": { en: "Deny", "pt-BR": "Negar" },
  "oauth.consent.revokeHint": {
    en: "You can disconnect it at any time in Settings.",
    "pt-BR": "Você pode desconectar a qualquer momento nas Configurações.",
  },
  "oauth.consent.invalid.title": {
    en: "This link no longer works",
    "pt-BR": "Este link não funciona mais",
  },
  "oauth.consent.invalid.description": {
    en: "It is invalid or has expired. Start the connection again from your AI app.",
    "pt-BR": "Ele é inválido ou expirou. Comece a conexão de novo pelo seu app de IA.",
  },

  "connectedApps.title": { en: "Connected AI apps", "pt-BR": "Apps de IA conectados" },
  "connectedApps.description": {
    en: "Apps you allowed to use your Kivo account through MCP.",
    "pt-BR": "Apps que você permitiu usar sua conta do Kivo pelo MCP.",
  },
  "connectedApps.empty": {
    en: "No apps connected yet.",
    "pt-BR": "Nenhum app conectado ainda.",
  },
  "connectedApps.connectedOn": {
    en: "Connected on {date}",
    "pt-BR": "Conectado em {date}",
  },
  "connectedApps.readOnly": { en: "Read only", "pt-BR": "Somente leitura" },
  "connectedApps.readWrite": {
    en: "Read and change",
    "pt-BR": "Ler e alterar",
  },
  "connectedApps.disconnect": { en: "Disconnect", "pt-BR": "Desconectar" },
  "connectedApps.disconnectTitle": {
    en: "Disconnect {client}?",
    "pt-BR": "Desconectar {client}?",
  },
  "connectedApps.disconnectDescription": {
    en: "It loses access to your account right away. You can connect it again later.",
    "pt-BR": "Ele perde o acesso à sua conta na hora. Você pode conectá-lo de novo depois.",
  },
  "connectedApps.disconnected": {
    en: "App disconnected",
    "pt-BR": "App desconectado",
  },

  "connectedApps.guide.title": {
    en: "Connect an AI app",
    "pt-BR": "Conectar um app de IA",
  },
  "connectedApps.guide.description": {
    en: "Kivo works with any AI app that supports remote MCP servers. Add Kivo with the URL below, sign in, and choose what the app may do.",
    "pt-BR":
      "O Kivo funciona com qualquer app de IA compatível com servidores MCP remotos. Adicione o Kivo com a URL abaixo, entre na sua conta e escolha o que o app pode fazer.",
  },
  "connectedApps.guide.serverUrl": {
    en: "MCP server URL",
    "pt-BR": "URL do servidor MCP",
  },
  "connectedApps.guide.copy": { en: "Copy URL", "pt-BR": "Copiar URL" },
  "connectedApps.guide.copied": { en: "URL copied", "pt-BR": "URL copiada" },
  "connectedApps.guide.claude.title": { en: "Claude", "pt-BR": "Claude" },
  "connectedApps.guide.claude.steps": {
    en: "Go to Customize → Connectors and choose Add custom connector. Paste the URL, keep Use Claude’s published identity, then select Add and Connect to sign in.",
    "pt-BR": "Vá em Personalizar → Conectores e escolha Adicionar conector personalizado. Cole a URL, mantenha Usar a identidade publicada do Claude, depois selecione Adicionar e Conectar para entrar.",
  },
  "connectedApps.guide.chatgpt.title": { en: "ChatGPT", "pt-BR": "ChatGPT" },
  "connectedApps.guide.chatgpt.steps": {
    en: "On the web, open Plugins, select + and Add custom MCP server. Name it Kivo, paste the URL, choose OAuth with client ID metadata documents, then create and install the plugin.",
    "pt-BR": "Na web, abra Plugins, selecione + e Adicionar servidor MCP personalizado. Dê o nome Kivo, cole a URL, escolha OAuth com documentos de metadados de client ID e depois crie e instale o plugin.",
  },
  "connectedApps.guide.other.title": {
    en: "Other apps",
    "pt-BR": "Outros apps",
  },
  "connectedApps.guide.other.steps": {
    en: "In Claude Code, run claude mcp add --transport http kivo followed by the URL. In Cursor, VS Code and similar tools, add a remote (HTTP) MCP server with the URL. The app opens Kivo in your browser to sign in.",
    "pt-BR":
      "No Claude Code, rode claude mcp add --transport http kivo seguido da URL. No Cursor, VS Code e ferramentas parecidas, adicione um servidor MCP remoto (HTTP) com a URL. O app abre o Kivo no navegador para você entrar.",
  },
  "connectedApps.guide.compatibility": {
    en: "The app has to support the MCP 2026-07-28 protocol and client ID metadata documents. Apps on older versions cannot connect yet.",
    "pt-BR":
      "O app precisa ser compatível com o protocolo MCP 2026-07-28 e com documentos de metadados de client ID. Apps em versões mais antigas ainda não conseguem se conectar.",
  },
} as const satisfies MessageTable;
