# Connecting Kivo to AI apps (MCP)

Kivo runs a remote [Model Context Protocol](https://modelcontextprotocol.io) server, so an AI app
can read and manage a Kivo account on the user's behalf. Users connect with their normal Kivo
sign-in; nobody copies a password or an API key into the AI app.

## Server URL

```
https://<your-kivo-domain>/api/mcp
```

Locally the server answers at `http://localhost:3000/api/mcp` (and `/mcp`). The same URL, with a
copy button, is on **Settings → Connect an AI app** in the web app.

## Requirements

The AI app must support:

- remote MCP over **Streamable HTTP**, protocol revision **2026-07-28** (older revisions are rejected);
- OAuth sign-in with **Client ID Metadata Documents** (CIMD). Dynamic client registration is off.

Deletes ask the user for confirmation through MCP elicitation. An app that cannot show an
elicitation can still read and write, but every delete tool refuses and tells the user to
delete in Kivo instead.

## Adding Kivo to an AI app

### Claude (claude.ai, desktop and mobile)

1. Go to **Customize → Connectors** and choose **Add custom connector**.
   On Team and Enterprise plans an Owner adds it under **Organization settings → Connectors**,
   then each member connects from **Customize → Connectors**.
2. Paste the server URL. Under OAuth client keep **Use Claude's published identity** (CIMD).
3. Select **Add**, then **Connect**. Kivo opens: sign in and choose what Claude may do.
4. In a chat, turn the connector on from the **+** menu → **Connectors**.

### Claude Code

```bash
claude mcp add --transport http kivo https://<your-kivo-domain>/api/mcp
```

Then run `/mcp` inside Claude Code and pick **kivo** to sign in.

### ChatGPT

1. On the web, open **Plugins**, select **+** and **Add custom MCP server**.
2. Name it Kivo, paste the server URL and choose **OAuth** with Client ID Metadata Documents.
3. Accept the risk warning, select **Create as a plugin**, then install the plugin and sign in.

### Cursor, VS Code and other MCP clients

Add a remote (HTTP) MCP server with the server URL. For clients configured by JSON:

```json
{
  "mcpServers": {
    "kivo": { "url": "https://<your-kivo-domain>/api/mcp" }
  }
}
```

The client opens Kivo in the browser to sign in the first time a tool is used.

## What the user agrees to

The consent screen names the app, shows the host its client ID document lives on, and lists:

| Scope | Meaning |
| --- | --- |
| `kivo:read` | Read wallets, cards, statements, transactions, categories, budgets and the dashboard. Always granted. |
| `kivo:write` | Create, edit, archive and delete. The user can untick **Allow changes** to grant read-only access. |

A read-only app that calls a write tool gets an `insufficient_scope` challenge, so the AI app can
ask the user to grant more access.

**Settings → Connected AI apps** lists every app with its access level. **Disconnect** deletes
the grant, and the next MCP request from that app is rejected immediately, even with an
unexpired token.

## Tools

All amounts are integer minor units (cents) and all dates are `YYYY-MM-DD`, exactly like the
tRPC API. Every tool calls the same tRPC procedure the web app does, so validation, business
rules and error messages are identical.

- **Read:** `get_dashboard`, `list_transactions`, `get_transaction_totals`, `get_transaction`,
  `get_transfer`, `list_wallets`, `list_categories`, `list_credit_cards`, `list_card_statements`,
  `list_budgets`, `get_budget_month`, `list_budget_months`, `list_recurring_series`.
- **Write:** create and edit income/expense, transfers, card purchases and card bill payments;
  mark as paid; create, edit and pause series; create, edit, archive and unarchive wallets,
  categories and cards; create, edit and pause budgets and set or reset one month's limit.
- **Delete (confirmed by the user):** `delete_transaction`, `delete_transfer`,
  `delete_recurring_series`, `delete_wallet`, `delete_category`, `delete_credit_card`,
  `delete_budget`.

## Deployment notes

- `/.well-known/*` must reach the server service: `vercel.json` rewrites it, because MCP clients
  look up `/.well-known/oauth-protected-resource/api/mcp` and
  `/.well-known/oauth-authorization-server/api/auth` at the domain root.
- `MCP_RESOURCE_URL` defaults to `<BETTER_AUTH_URL origin>/api/mcp`. Set it only if the public
  MCP URL differs.
- Access tokens are JWTs signed with keys in the `jwks` table, audience-bound to the MCP URL.
