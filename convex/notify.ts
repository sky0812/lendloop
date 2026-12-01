import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { sign } from "./_hmac";

export const sendRequestNotification = internalAction({
  args: {
    requestId: v.id("requests"),
    event: v.union(v.literal("created"), v.literal("approved"), v.literal("declined")),
  },
  handler: async (_ctx, { requestId, event }) => {
    const url = process.env.N8N_REQUEST_WEBHOOK_URL;
    const secret = process.env.LENDLOOP_WEBHOOK_SECRET;
    if (!url || !secret) {
      console.warn("notify: missing N8N_REQUEST_WEBHOOK_URL or LENDLOOP_WEBHOOK_SECRET, skipping");
      return { skipped: true };
    }
    const body = JSON.stringify({ requestId, event });
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = await sign(body, secret, timestamp);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-signature": signature,
        "x-lendloop-timestamp": timestamp,
      },
      body,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`n8n webhook failed: ${res.status} ${text}`);
    }
    return { ok: true };
  },
});
