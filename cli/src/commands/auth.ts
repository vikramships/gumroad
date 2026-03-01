import { Command } from "commander";
import { saveConfig, loadConfig, clearConfig } from "../config.js";
import { GumroadClient } from "../api.js";

export function registerAuth(program: Command) {
  const auth = program.command("auth").description("Manage authentication");

  auth
    .command("login <token>")
    .description("Authenticate with a Gumroad API token")
    .action(async (token: string) => {
      const apiUrl = program.opts().apiUrl;
      // Validate token BEFORE persisting — never wipe a good prior credential
      try {
        const client = new GumroadClient({
          access_token: token,
          api_url: apiUrl || "https://api.gumroad.com",
        });
        const data = await client.user();
        const user = data.user as Record<string, unknown>;
        saveConfig(token, apiUrl);
        console.log(`Authenticated as ${user.name || user.email}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`Authentication failed: ${msg}`);
        process.exit(1);
      }
    });

  auth
    .command("status")
    .description("Show current authentication status")
    .action(async () => {
      const config = loadConfig();
      if (!config) {
        console.log("Not authenticated. Run: gumroad auth login <token>");
        return;
      }
      try {
        const client = new GumroadClient(config);
        const data = await client.user();
        const user = data.user as Record<string, unknown>;
        console.log(`Authenticated as ${user.name || user.email}`);
        console.log(`API: ${config.api_url}`);
      } catch {
        console.log("Token stored but invalid. Run: gumroad auth login <token>");
      }
    });

  auth
    .command("logout")
    .description("Remove stored credentials")
    .action(() => {
      clearConfig();
      console.log("Logged out.");
    });
}
