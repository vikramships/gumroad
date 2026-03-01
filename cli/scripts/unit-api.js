#!/usr/bin/env node
import assert from "node:assert/strict";
import http from "node:http";
import { GumroadClient, GumroadApiError } from "../dist/api.js";

async function withServer(handler, fn) {
  const server = http.createServer(handler);
  await new Promise((resolve) => server.listen(0, resolve));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const client = new GumroadClient({
    access_token: "token",
    api_url: `http://127.0.0.1:${port}`,
  });

  try {
    await fn(client);
  } finally {
    server.close();
  }
}

async function main() {
  // JSON-expected success responses should fail loudly when server replies with text.
  await withServer((req, res) => {
    if (req.url === "/v2/user") {
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("ok");
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ success: false, message: "not found" }));
  }, async (client) => {
    await assert.rejects(
      () => client.user(),
      (error) =>
        error instanceof GumroadApiError &&
        error.status === 200 &&
        error.message.includes("Expected JSON response"),
    );
  });

  // 204 no-content is a valid success.
  await withServer((req, res) => {
    if (req.url === "/v2/products/abc" && req.method === "DELETE") {
      res.writeHead(204);
      res.end();
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ success: false, message: "not found" }));
  }, async (client) => {
    const response = await client.deleteProduct("abc");
    assert.deepEqual(response, {});
  });

  // Global 404 on webhook endpoint should be treated as a hard failure.
  await withServer((req, res) => {
    if (req.url?.startsWith("/v2/resource_subscriptions")) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ success: false, message: "route missing" }));
      return;
    }
    res.writeHead(500, { "content-type": "text/plain" });
    res.end("unexpected");
  }, async (client) => {
    await assert.rejects(
      () => client.webhooks(),
      (error) => error instanceof GumroadApiError && error.status === 404,
    );
  });

  console.log("unit-api: ok");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
