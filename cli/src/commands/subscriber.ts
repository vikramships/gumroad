import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output, table } from "../output.js";

export function registerSubscriber(program: Command) {
  const sub = program.command("subscriber").description("Manage subscribers");

  sub
    .command("list <product_id>")
    .description("List subscribers for a product")
    .action(async (productId: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.subscribers(productId);
      const subs = data.subscribers as Record<string, unknown>[];

      if (program.opts().json) {
        output(subs);
        return;
      }

      table(subs, [
        { key: "id", label: "ID", width: 14 },
        { key: "email", label: "Email", width: 30 },
        { key: "status", label: "Status", width: 12 },
        { key: "created_at", label: "Since", width: 20 },
      ]);
    });

  sub
    .command("view <id>")
    .description("View subscriber details")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.subscriber(id);
      output(data.subscriber);
    });
}
