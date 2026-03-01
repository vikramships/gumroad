#!/usr/bin/env node
// Smoke test — requires GUMROAD_API_TOKEN to be set
// Usage: GUMROAD_API_TOKEN=<token> npm run test:smoke
// All commands use static string args — no user input interpolated into shell.
// Tests run in an isolated temp HOME so they never touch the developer's real config.

import { spawnSync, spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const token = process.env["GUMROAD_API_TOKEN"];
if (!token) {
  console.error("Set GUMROAD_API_TOKEN to run smoke tests.");
  process.exit(1);
}

// Isolated temp HOME — prevents tests from touching ~/.config/gumroad
const tempHome = mkdtempSync(join(tmpdir(), "gumroad-smoke-"));
process.on("exit", () => rmSync(tempHome, { recursive: true, force: true }));

let passed = 0;
let failed = 0;

// Env for all child processes: override HOME to isolate config
const childEnv = { ...process.env, HOME: tempHome };

function run(label, args, stdin) {
  const result = spawnSync("node", ["dist/index.js", ...args], {
    encoding: "utf-8",
    input: stdin,
    env: childEnv,
  });
  const out = result.stdout || "";
  const ok = result.status === 0;
  if (ok) {
    console.log(`  ✓  ${label}`);
    passed++;
  } else {
    console.error(`  ✗  ${label}: ${(result.stderr || "").split("\n")[0]}`);
    failed++;
  }
  return out;
}

function assertIncludes(label, str, expected) {
  if (str && str.includes(expected)) {
    console.log(`  ✓  ${label}`);
    passed++;
  } else {
    console.error(`  ✗  ${label} (expected "${expected}")`);
    failed++;
  }
}

console.log("\nGumroad CLI smoke tests\n");

run("auth login", ["auth", "login", token]);
const status = run("auth status", ["auth", "status"]);
assertIncludes("auth status shows API URL", status, "https://api.gumroad.com");

const userText = run("user (text)", ["user"]);
assertIncludes("user shows Email field", userText, "Email:");

const userJson = run("user --json", ["--json", "user"]);
try {
  const parsed = JSON.parse(userJson);
  assertIncludes("user --json has email key", JSON.stringify(parsed), "email");
} catch {
  console.error("  ✗  user --json produced invalid JSON");
  failed++;
}

run("product list", ["product", "list"]);
run("product list --json", ["--json", "product", "list"]);
run("sale list", ["sale", "list"]);
run("webhook list", ["webhook", "list"]);

// MCP is a persistent stdio server — spawn, send one request, read one line, then kill
try {
  const mcpProc = spawn("node", ["dist/index.js", "mcp"], {
    stdio: ["pipe", "pipe", "ignore"],
    env: childEnv,
  });
  const mcpLine = await new Promise((resolve, reject) => {
    let buf = "";
    mcpProc.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      const nl = buf.indexOf("\n");
      if (nl !== -1) { mcpProc.kill(); resolve(buf.slice(0, nl).trim()); }
    });
    mcpProc.on("error", reject);
    setTimeout(() => { mcpProc.kill(); reject(new Error("timeout")); }, 5000);
    mcpProc.stdin.write('{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}\n');
  });
  const parsed = JSON.parse(mcpLine);
  const tools = parsed.result?.tools ?? [];
  console.log(`  ✓  mcp tools/list`);
  passed++;
  assertIncludes("mcp has gumroad_user tool", JSON.stringify(tools), "gumroad_user");
  assertIncludes("mcp has gumroad_products_list", JSON.stringify(tools), "gumroad_products_list");
} catch (err) {
  console.error(`  ✗  mcp tools/list: ${err.message}`);
  failed++;
}

run("auth logout", ["auth", "logout"]);

console.log(`\n${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
