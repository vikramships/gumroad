import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output, table } from "../output.js";

export function registerOffer(program: Command) {
  const offer = program.command("offer").description("Manage offer codes");

  offer
    .command("list <product_id>")
    .description("List offer codes for a product")
    .action(async (productId: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.offerCodes(productId);
      const codes = data.offer_codes as Record<string, unknown>[];

      if (program.opts().json) {
        output(codes);
        return;
      }

      table(codes, [
        { key: "id", label: "ID", width: 14 },
        { key: "name", label: "Code", width: 20 },
        { key: "amount_off", label: "Discount", width: 10 },
        { key: "offer_type", label: "Type", width: 10 },
        { key: "max_purchase_count", label: "Max Uses", width: 10 },
      ]);
    });

  offer
    .command("create <product_id>")
    .description("Create an offer code")
    .requiredOption("--name <name>", "Offer code name")
    .requiredOption("--amount <n>", "Amount off", parseFloat)
    .option("--type <type>", "cents or percent", "cents")
    .option("--max-uses <n>", "Max purchase count", parseInt)
    .option("--universal", "Universal offer code")
    .action(async (productId: string, opts) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.createOfferCode(productId, {
        name: opts.name,
        amount_off: opts.amount,
        offer_type: opts.type,
        max_purchase_count: opts.maxUses,
        universal: opts.universal,
      });
      output(data.offer_code);
    });

  offer
    .command("update <product_id> <offer_id>")
    .description("Update an offer code")
    .option("--max-uses <n>", "Max purchase count", parseInt)
    .action(async (productId: string, offerId: string, opts) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.updateOfferCode(productId, offerId, {
        max_purchase_count: opts.maxUses,
      });
      console.log("Offer code updated.");
    });

  offer
    .command("delete <product_id> <offer_id>")
    .description("Delete an offer code")
    .action(async (productId: string, offerId: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.deleteOfferCode(productId, offerId);
      console.log("Offer code deleted.");
    });
}
