import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output } from "../output.js";

export function registerLicense(program: Command) {
  const lic = program.command("license").description("Manage licenses");

  lic
    .command("verify <product_id> <key>")
    .description("Verify a license key")
    .action(async (productId: string, key: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      const data = await client.verifyLicense(productId, key);

      if (program.opts().json) {
        output(data);
        return;
      }

      const p = data.purchase as Record<string, unknown>;
      console.log(`Valid:     ${data.success}`);
      console.log(`Uses:      ${p?.uses}`);
      console.log(`Email:     ${p?.email}`);
    });

  lic
    .command("enable <product_id> <key>")
    .description("Enable a license key")
    .action(async (productId: string, key: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.enableLicense(productId, key);
      console.log("License enabled.");
    });

  lic
    .command("disable <product_id> <key>")
    .description("Disable a license key")
    .action(async (productId: string, key: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.disableLicense(productId, key);
      console.log("License disabled.");
    });

  lic
    .command("decrement <product_id> <key>")
    .description("Decrement license uses count")
    .action(async (productId: string, key: string) => {
      const client = new GumroadClient(requireConfig(program.opts().apiUrl));
      await client.decrementLicense(productId, key);
      console.log("License uses decremented.");
    });
}
