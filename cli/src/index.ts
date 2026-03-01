#!/usr/bin/env node

import { Command } from "commander";
import { registerAuth } from "./commands/auth.js";
import { registerUser } from "./commands/user.js";
import { registerProduct } from "./commands/product.js";
import { registerSale } from "./commands/sale.js";
import { registerSubscriber } from "./commands/subscriber.js";
import { registerLicense } from "./commands/license.js";
import { registerOffer } from "./commands/offer.js";
import { registerWebhook } from "./commands/webhook.js";
import { startMcpServer } from "./mcp/server.js";

const program = new Command();

program
  .name("gumroad")
  .description("AI-native CLI for Gumroad")
  .version("0.1.0")
  .option("--json", "Output raw JSON (useful for scripting and AI agents)")
  .option("--api-url <url>", "Custom API base URL (for self-hosted instances)");

registerAuth(program);
registerUser(program);
registerProduct(program);
registerSale(program);
registerSubscriber(program);
registerLicense(program);
registerOffer(program);
registerWebhook(program);

program
  .command("mcp")
  .description("Start MCP server over stdio (for Claude Code, Cursor, etc.)")
  .action(async () => {
    await startMcpServer(program.opts().apiUrl);
  });

program.parseAsync().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
