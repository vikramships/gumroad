import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output, table } from "../output.js";

export function registerProduct(program: Command) {
  const prod = program.command("product").description("Manage products");

  prod
    .command("list")
    .description("List all products")
    .action(async () => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.products();
      const products = data.products as Record<string, unknown>[];

      if (program.opts().json) {
        output(products);
        return;
      }

      table(products, [
        { key: "id", label: "ID", width: 14 },
        { key: "name", label: "Name", width: 30 },
        { key: "price", label: "Price", width: 10 },
        { key: "sales_count", label: "Sales", width: 8 },
        { key: "published", label: "Live", width: 6 },
      ]);
    });

  prod
    .command("view <id>")
    .description("View product details")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.product(id);
      const p = data.product as Record<string, unknown>;

      if (program.opts().json) {
        output(p);
        return;
      }

      console.log(`Name:        ${p.name}`);
      console.log(`ID:          ${p.id}`);
      console.log(`Price:       ${p.formatted_price}`);
      console.log(`Sales:       ${p.sales_count}`);
      console.log(`Revenue:     ${p.sales_usd_cents}`);
      console.log(`Published:   ${p.published}`);
      console.log(`URL:         ${p.short_url}`);
    });

  prod
    .command("enable <id>")
    .description("Enable a product")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.enableProduct(id);
      console.log(`Product ${id} enabled.`);
    });

  prod
    .command("disable <id>")
    .description("Disable a product")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.disableProduct(id);
      console.log(`Product ${id} disabled.`);
    });

  prod
    .command("delete <id>")
    .description("Delete a product")
    .action(async (id: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.deleteProduct(id);
      console.log(`Product ${id} deleted.`);
    });
}
