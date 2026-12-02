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
    const correlationId = crypto.randomUUID();
    const body = JSON.stringify({ requestId, event });
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = await sign(body, secret, timestamp);
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-lendloop-signature": signature,
        "x-lendloop-timestamp": timestamp,
        "x-lendloop-correlation-id": correlationId,
      },
      body,
    });
    console.log(JSON.stringify({ msg: "notify", correlationId, requestId, event, status: res.status }));
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`n8n webhook failed: ${res.status} ${text} (correlation ${correlationId})`);
    }
    return { ok: true, correlationId };
  },
});
