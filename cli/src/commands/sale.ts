import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output, table } from "../output.js";

export function registerSale(program: Command) {
  const sale = program.command("sale").description("Manage sales");

  sale
    .command("list")
    .description("List sales")
    .option("--page-key <key>", "Pagination cursor")
    .option("--before <date>", "Filter sales before date (ISO)")
    .option("--after <date>", "Filter sales after date (ISO)")
    .action(async (opts) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.sales({
        page_key: opts.pageKey,
        before: opts.before,
        after: opts.after,
      });
      const sales = data.sales as Record<string, unknown>[];

      if (program.opts().json) {
        output({ sales, next_page_key: data.next_page_key });
        return;
      }

      table(sales, [
        { key: "id", label: "ID", width: 14 },
        { key: "product_name", label: "Product", width: 25 },
        { key: "formatted_display_price", label: "Price", width: 10 },
        { key: "email", label: "Email", width: 25 },
        { key: "created_at", label: "Date", width: 20 },
      ]);
      if (data.next_page_key) {
        console.log(`\nNext page: --page-key ${data.next_page_key}`);
      }
    });

  sale
    .command("view <id>")
    .description("View sale details")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.sale(id);
      output(data.sale);
    });

  sale
    .command("refund <id>")
    .description("Refund a sale")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.refundSale(id);
      console.log(`Sale ${id} refunded.`);
    });

  sale
    .command("ship <id>")
    .description("Mark a sale as shipped")
    .option("--tracking <url>", "Tracking URL")
    .action(async (id: string, opts) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.markShipped(id, opts.tracking);
      console.log(`Sale ${id} marked as shipped.`);
    });
}
