# Gumroad CLI

AI-native command-line interface for Gumroad. Built for creators and AI agents.

Inspired by [`gh`](https://cli.github.com/) — the same ergonomics, for Gumroad.

## Install

```bash
cd cli
npm install
npm run build
npm link   # makes `gumroad` available globally
```

Requires Node.js 18+.

## Authentication

Get your API token from [gumroad.com/api](https://app.gumroad.com/api).

```bash
gumroad auth login <your-token>
gumroad auth status
gumroad auth logout
```

Token is stored at `~/.config/gumroad/config.json` with restricted permissions.

## Commands

### User

```bash
gumroad user                  # show your profile
gumroad user --json           # JSON output
```

### Products

```bash
gumroad product list          # table of all products
gumroad product view <id>     # product details
gumroad product enable <id>
gumroad product disable <id>
gumroad product delete <id>
```

### Sales

```bash
gumroad sale list                          # recent sales
gumroad sale list --after 2025-01-01       # filter by date
gumroad sale list --page-key <key>         # paginate
gumroad sale view <id>
gumroad sale refund <id>
gumroad sale ship <id> --tracking <url>
```

### Subscribers

```bash
gumroad subscriber list <product_id>
gumroad subscriber view <subscriber_id>
```

### Licenses

```bash
gumroad license verify <product_id> <key>
gumroad license enable <product_id> <key>
gumroad license disable <product_id> <key>
gumroad license decrement <product_id> <key>
```

### Offer Codes

```bash
gumroad offer list <product_id>
gumroad offer create <product_id> --name SUMMER --amount 500 --type cents
gumroad offer update <product_id> <offer_id> --max-uses 100
gumroad offer delete <product_id> <offer_id>
```

### Webhooks

```bash
gumroad webhook list
gumroad webhook create https://example.com/hook sale
gumroad webhook delete <id>
```

Supported resources: `sale`, `refund`, `dispute`, `dispute_won`, `cancellation`, `subscription_updated`, `subscription_ended`, `subscription_restarted`.

## Global Options

| Flag | Description |
|------|-------------|
| `--json` | Output raw JSON instead of formatted tables |
| `--api-url <url>` | Custom API base URL (for self-hosted instances) |
| `--version` | Show version |
| `--help` | Show help |

## MCP Server

The CLI includes a built-in [Model Context Protocol](https://modelcontextprotocol.io/) server, making Gumroad data accessible to AI tools like Claude Code, Cursor, and Claude Desktop.

### Setup for Claude Code

Add to your Claude Code MCP config (`.mcp.json` or settings):

```json
{
  "mcpServers": {
    "gumroad": {
      "command": "gumroad",
      "args": ["mcp"]
    }
  }
}
```

### Setup for Claude Desktop

Add to `~/Library/Application Support/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "gumroad": {
      "command": "gumroad",
      "args": ["mcp"]
    }
  }
}
```

### Available MCP Tools

| Tool | Description |
|------|-------------|
| `gumroad_user` | Get authenticated user info |
| `gumroad_products_list` | List all products |
| `gumroad_product_view` | View product details |
| `gumroad_sales_list` | List sales with date filters |
| `gumroad_sale_view` | View sale details |
| `gumroad_subscribers_list` | List subscribers for a product |
| `gumroad_license_verify` | Verify a license key |
| `gumroad_offers_list` | List offer codes |
| `gumroad_webhooks_list` | List webhooks |
| `gumroad_payouts_list` | List payout history |

### Example Agent Usage

Once configured, you can ask Claude:

> "How many sales did I make this week?"
> "List all my products and their revenue."
> "Verify license key ABC-123 for product xyz."

## Self-Hosted

For self-hosted Gumroad instances, pass the API URL:

```bash
gumroad --api-url https://gumroad.example.com auth login <token>
```

Or set it via environment variable:

```bash
export GUMROAD_API_URL=https://gumroad.example.com
```

## Architecture

```
cli/
├── src/
│   ├── index.ts          # Entry point
│   ├── config.ts         # Token persistence
│   ├── api.ts            # Gumroad V2 API client
│   ├── output.ts         # Table/JSON formatting
│   ├── commands/         # CLI subcommands
│   └── mcp/server.ts     # MCP server
├── package.json
└── tsconfig.json
```

Dependencies are minimal: `commander` for CLI, `@modelcontextprotocol/server` + `zod` for MCP, and native `fetch` for HTTP.
