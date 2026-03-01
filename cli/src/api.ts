import type { GumroadConfig } from "./config.js";

type Params = Record<string, string | number | boolean | undefined>;

export class GumroadApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly path: string,
    public readonly responseBody: string,
  ) {
    super(message);
    this.name = "GumroadApiError";
  }
}

function isNoSubscriptionsResponse(error: GumroadApiError): boolean {
  if (error.path !== "/resource_subscriptions") return false;
  if (!(error.status === 404 || error.status === 422)) return false;

  const text = `${error.message}\n${error.responseBody}`.toLowerCase();
  return (
    text.includes("resource_name") ||
    text.includes("resource subscription") ||
    text.includes("resource_subscriptions")
  );
}

export class GumroadClient {
  private baseUrl: string;
  private token: string;

  constructor(config: GumroadConfig) {
    this.baseUrl = config.api_url;
    this.token = config.access_token;
  }

  private async request(
    method: string,
    path: string,
    params?: Params,
  ): Promise<Record<string, unknown>> {
    const url = new URL(`/v2${path}`, this.baseUrl);

    let body: string | undefined;
    if (params && method === "GET") {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined) url.searchParams.set(k, String(v));
      }
    } else if (params) {
      body = new URLSearchParams(
        Object.fromEntries(
          Object.entries(params)
            .filter(([, v]) => v !== undefined)
            .map(([k, v]) => [k, String(v)]),
        ),
      ).toString();
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
    };
    if (body) headers["Content-Type"] = "application/x-www-form-urlencoded";

    const res = await fetch(url.toString(), { method, headers, body });
    const rawText = await res.text();

    let data: Record<string, unknown> = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        if (!res.ok) {
          throw new GumroadApiError(
            `HTTP ${res.status}: ${rawText.slice(0, 200)}`,
            res.status,
            path,
            rawText,
          );
        }
        if (res.status === 204 || res.status === 205) {
          return {};
        }
        throw new GumroadApiError(
          `HTTP ${res.status}: Expected JSON response`,
          res.status,
          path,
          rawText,
        );
      }
    } else if (res.status === 204 || res.status === 205) {
      return {};
    } else if (!res.ok) {
      throw new GumroadApiError(
        `HTTP ${res.status}: Empty error response`,
        res.status,
        path,
        "",
      );
    } else {
      throw new GumroadApiError(
        `HTTP ${res.status}: Empty success response`,
        res.status,
        path,
        "",
      );
    }

    if (!res.ok || data.success === false) {
      const msg = (data.message as string) || `API error ${res.status}`;
      throw new GumroadApiError(msg, res.status, path, rawText);
    }

    return data;
  }

  private get(path: string, params?: Params) {
    return this.request("GET", path, params);
  }

  private post(path: string, params?: Params) {
    return this.request("POST", path, params);
  }

  private put(path: string, params?: Params) {
    return this.request("PUT", path, params);
  }

  private del(path: string, params?: Params) {
    return this.request("DELETE", path, params);
  }

  // ── User ──────────────────────────────────
  user() {
    return this.get("/user");
  }

  // ── Products ──────────────────────────────
  products() {
    return this.get("/products");
  }

  product(id: string) {
    return this.get(`/products/${id}`);
  }

  enableProduct(id: string) {
    return this.put(`/products/${id}/enable`);
  }

  disableProduct(id: string) {
    return this.put(`/products/${id}/disable`);
  }

  deleteProduct(id: string) {
    return this.del(`/products/${id}`);
  }

  // ── Sales ─────────────────────────────────
  sales(params?: { after?: string; before?: string; page_key?: string }) {
    return this.get("/sales", params);
  }

  sale(id: string) {
    return this.get(`/sales/${id}`);
  }

  refundSale(id: string) {
    return this.put(`/sales/${id}/refund`);
  }

  markShipped(id: string, tracking?: string) {
    return this.put(`/sales/${id}/mark_as_shipped`, {
      tracking_url: tracking,
    });
  }

  // ── Subscribers ───────────────────────────
  subscribers(productId: string) {
    return this.get(`/products/${productId}/subscribers`);
  }

  subscriber(id: string) {
    return this.get(`/subscribers/${id}`);
  }

  // ── Licenses ──────────────────────────────
  verifyLicense(productId: string, key: string) {
    return this.post("/licenses/verify", {
      product_id: productId,
      license_key: key,
    });
  }

  enableLicense(productId: string, key: string) {
    return this.put("/licenses/enable", {
      product_id: productId,
      license_key: key,
    });
  }

  disableLicense(productId: string, key: string) {
    return this.put("/licenses/disable", {
      product_id: productId,
      license_key: key,
    });
  }

  decrementLicense(productId: string, key: string) {
    return this.put("/licenses/decrement_uses_count", {
      product_id: productId,
      license_key: key,
    });
  }

  // ── Offer codes ───────────────────────────
  offerCodes(productId: string) {
    return this.get(`/products/${productId}/offer_codes`);
  }

  createOfferCode(
    productId: string,
    params: {
      name: string;
      amount_off: number;
      offer_type?: string;
      max_purchase_count?: number;
      universal?: boolean;
    },
  ) {
    return this.post(`/products/${productId}/offer_codes`, params);
  }

  updateOfferCode(
    productId: string,
    id: string,
    params: { max_purchase_count?: number },
  ) {
    return this.put(`/products/${productId}/offer_codes/${id}`, params);
  }

  deleteOfferCode(productId: string, id: string) {
    return this.del(`/products/${productId}/offer_codes/${id}`);
  }

  // ── Webhooks (resource subscriptions) ─────
  // Gumroad requires resource_name to list — fetch all known types.
  // Only swallow known "no subscriptions for this resource" responses.
  async webhooks() {
    const resources = [
      "sale", "refund", "dispute", "dispute_won",
      "cancellation", "subscription_updated",
      "subscription_ended", "subscription_restarted",
    ];

    const all: unknown[] = [];
    for (const r of resources) {
      try {
        const data = await this.get("/resource_subscriptions", { resource_name: r });
        const subs = data.resource_subscriptions as unknown[];
        all.push(...subs);
      } catch (err) {
        if (err instanceof GumroadApiError && isNoSubscriptionsResponse(err)) {
          continue;
        }
        throw err;
      }
    }

    return { success: true, resource_subscriptions: all };
  }

  createWebhook(postUrl: string, resourceName: string) {
    return this.put("/resource_subscriptions", {
      post_url: postUrl,
      resource_name: resourceName,
    });
  }

  deleteWebhook(id: string) {
    return this.del(`/resource_subscriptions/${id}`);
  }

  // ── Payouts ───────────────────────────────
  payouts() {
    return this.get("/payouts");
  }

  payout(id: string) {
    return this.get(`/payouts/${id}`);
  }

  upcomingPayouts() {
    return this.get("/payouts/upcoming");
  }
}
