import { Command } from "commander";
import { requireConfig } from "../config.js";
import { GumroadClient } from "../api.js";
import { output } from "../output.js";

export function registerUser(program: Command) {
  program
    .command("user")
    .description("Show authenticated user info")
    .action(async () => {
      const config = requireConfig(program.opts().apiUrl);
      const client = new GumroadClient(config);
      const data = await client.user();
      const user = data.user as Record<string, unknown>;

      if (program.opts().json) {
        output(user);
        return;
      }

      console.log(`Name:    ${user.name}`);
      console.log(`Email:   ${user.email}`);
      console.log(`Bio:     ${user.bio || "(none)"}`);
      console.log(`URL:     ${user.url}`);
    });
}
