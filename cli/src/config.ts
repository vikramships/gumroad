import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONFIG_DIR = join(homedir(), ".config", "gumroad");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export interface GumroadConfig {
  access_token: string;
  api_url: string;
}

const DEFAULT_API_URL =
  process.env["GUMROAD_API_URL"] || "https://api.gumroad.com";

export function loadConfig(): GumroadConfig | null {
  if (!existsSync(CONFIG_FILE)) return null;
  try {
    const raw = readFileSync(CONFIG_FILE, "utf-8");
    const data = JSON.parse(raw);
    if (!data.access_token) return null;
    return {
      access_token: data.access_token,
      api_url: data.api_url || DEFAULT_API_URL,
    };
  } catch {
    return null;
  }
}

export function saveConfig(token: string, apiUrl?: string): void {
  mkdirSync(CONFIG_DIR, { recursive: true });
  const config: GumroadConfig = {
    access_token: token,
    api_url: apiUrl || DEFAULT_API_URL,
  };
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n", {
    mode: 0o600,
  });
}

export function clearConfig(): void {
  if (existsSync(CONFIG_FILE)) unlinkSync(CONFIG_FILE);
}

export function requireConfig(apiUrlOverride?: string): GumroadConfig {
  const config = loadConfig();
  if (!config) {
    console.error("Not authenticated. Run: gumroad auth login <token>");
    process.exit(1);
  }
  if (apiUrlOverride) config.api_url = apiUrlOverride;
  return config;
}
