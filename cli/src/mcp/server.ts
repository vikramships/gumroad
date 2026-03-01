import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";

function json(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

export async function startMcpServer(apiUrlOverride?: string) {
  const config = requireConfig(apiUrlOverride);
  const client = new GumroadClient(config);

  const server = new McpServer(
    { name: "gumroad", version: "0.1.0" },
    { capabilities: { tools: {} } },
  );

  // ── User ──────────────────────────────────
  server.registerTool(
    "gumroad_user",
    {
      description: "Get authenticated Gumroad user info (name, email, profile URL)",
      inputSchema: z.object({}),
    },
    async () => json(await client.user()),
  );

  // ── Products ──────────────────────────────
  server.registerTool(
    "gumroad_products_list",
    {
      description: "List all products for the authenticated user",
      inputSchema: z.object({}),
    },
    async () => json(await client.products()),
  );

  server.registerTool(
    "gumroad_product_view",
    {
      description: "Get details of a specific product by ID",
      inputSchema: z.object({
        product_id: z.string().describe("The product ID"),
      }),
    },
    async ({ product_id }) => json(await client.product(product_id)),
  );

  // ── Sales ─────────────────────────────────
  server.registerTool(
    "gumroad_sales_list",
    {
      description: "List sales with optional date filters and pagination",
      inputSchema: z.object({
        after: z.string().optional().describe("ISO date — only sales after this date"),
        before: z.string().optional().describe("ISO date — only sales before this date"),
        page_key: z.string().optional().describe("Pagination cursor from previous response"),
      }),
    },
    async (params) => json(await client.sales(params)),
  );

  server.registerTool(
    "gumroad_sale_view",
    {
      description: "Get details of a specific sale by ID",
      inputSchema: z.object({
        sale_id: z.string().describe("The sale ID"),
      }),
    },
    async ({ sale_id }) => json(await client.sale(sale_id)),
  );

  // ── Subscribers ───────────────────────────
  server.registerTool(
    "gumroad_subscribers_list",
    {
      description: "List subscribers for a specific product",
      inputSchema: z.object({
        product_id: z.string().describe("The product ID"),
      }),
    },
    async ({ product_id }) => json(await client.subscribers(product_id)),
  );

  // ── Licenses ──────────────────────────────
  server.registerTool(
    "gumroad_license_verify",
    {
      description: "Verify a license key for a product. Returns purchase info and remaining uses.",
      inputSchema: z.object({
        product_id: z.string().describe("The product ID"),
        license_key: z.string().describe("The license key to verify"),
      }),
    },
    async ({ product_id, license_key }) =>
      json(await client.verifyLicense(product_id, license_key)),
  );

  // ── Offers ────────────────────────────────
  server.registerTool(
    "gumroad_offers_list",
    {
      description: "List offer codes for a product",
      inputSchema: z.object({
        product_id: z.string().describe("The product ID"),
      }),
    },
    async ({ product_id }) => json(await client.offerCodes(product_id)),
  );

  // ── Webhooks ──────────────────────────────
  server.registerTool(
    "gumroad_webhooks_list",
    {
      description: "List all webhook subscriptions",
      inputSchema: z.object({}),
    },
    async () => json(await client.webhooks()),
  );

  // ── Payouts ───────────────────────────────
  server.registerTool(
    "gumroad_payouts_list",
    {
      description: "List payout history",
      inputSchema: z.object({}),
    },
    async () => json(await client.payouts()),
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Gumroad MCP server running on stdio");
}
