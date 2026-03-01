import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output, table } from "../output.js";

const RESOURCES = [
  "sale",
  "refund",
  "dispute",
  "dispute_won",
  "cancellation",
  "subscription_updated",
  "subscription_ended",
  "subscription_restarted",
];

export function registerWebhook(program: Command) {
  const wh = program.command("webhook").description("Manage webhooks");

  wh.command("list")
    .description("List webhook subscriptions")
    .action(async () => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.webhooks();
      const subs = data.resource_subscriptions as Record<string, unknown>[];

      if (program.opts().json) {
        output(subs);
        return;
      }

      table(subs, [
        { key: "id", label: "ID", width: 14 },
        { key: "resource_name", label: "Resource", width: 22 },
        { key: "post_url", label: "URL", width: 40 },
      ]);
    });

  wh.command("create <url> <resource>")
    .description(`Create a webhook (resources: ${RESOURCES.join(", ")})`)
    .action(async (url: string, resource: string) => {
      if (!RESOURCES.includes(resource)) {
        console.error(`Invalid resource. Choose from: ${RESOURCES.join(", ")}`);
        process.exit(1);
      }
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.createWebhook(url, resource);
      output(data.resource_subscription);
    });

  wh.command("delete <id>")
    .description("Delete a webhook subscription")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.deleteWebhook(id);
      console.log("Webhook deleted.");
    });
}
