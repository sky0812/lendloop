import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verify } from "./_hmac";

const http = httpRouter();

async function readAndVerify(req: Request): Promise<{ body: string; ok: true } | { ok: false; status: number; reason: string }> {
  const secret = process.env.LENDLOOP_WEBHOOK_SECRET;
  if (!secret) return { ok: false, status: 500, reason: "server missing LENDLOOP_WEBHOOK_SECRET" };
  const body = await req.text();
  const signature = req.headers.get("x-lendloop-signature");
  const timestamp = req.headers.get("x-lendloop-timestamp");
  const correlationId = req.headers.get("x-lendloop-correlation-id");
  const path = new URL(req.url).pathname;
  const result = await verify({ body, signature, timestamp, secret });
  if (!result.ok) {
    console.warn(JSON.stringify({ msg: "webhook rejected", path, reason: result.reason, correlationId }));
    return { ok: false, status: 401, reason: result.reason };
  }
  console.log(JSON.stringify({ msg: "webhook accepted", path, correlationId }));
  return { ok: true, body };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

http.route({
  path: "/r/overdue",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const r = await readAndVerify(req);
    if (!r.ok) return jsonResponse({ error: r.reason }, r.status);
    let payload: { today?: string };
    try {
      payload = r.body.length ? JSON.parse(r.body) : {};
    } catch {
      return jsonResponse({ error: "bad json" }, 400);
    }
    const today = payload.today ?? new Date().toISOString().slice(0, 10);
    const loans = await ctx.runQuery(internal.loans.listOverdue, { today });
    return jsonResponse({ today, loans });
  }),
});

http.route({
  path: "/r/request",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const r = await readAndVerify(req);
    if (!r.ok) return jsonResponse({ error: r.reason }, r.status);
    let payload: { requestId?: string; event?: string };
    try {
      payload = JSON.parse(r.body);
    } catch {
      return jsonResponse({ error: "bad json" }, 400);
    }
    if (!payload.requestId) return jsonResponse({ error: "requestId required" }, 400);
    if (payload.event !== "created" && payload.event !== "approved" && payload.event !== "declined") {
      return jsonResponse({ error: "event must be created, approved or declined" }, 400);
    }
    const detail = await ctx.runQuery(internal.requestsInternal.getDetail, {
      requestId: payload.requestId as any,
      event: payload.event,
    });
    if (!detail) return jsonResponse({ error: "not found" }, 404);
    return jsonResponse(detail);
  }),
});

http.route({
  path: "/r/reminder-sent",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const r = await readAndVerify(req);
    if (!r.ok) return jsonResponse({ error: r.reason }, r.status);
    let payload: {
      loanId?: string;
      dateKey?: string;
      channel?: string;
      status?: "sent" | "error";
      detail?: string;
    };
    try {
      payload = JSON.parse(r.body);
    } catch {
      return jsonResponse({ error: "bad json" }, 400);
    }
    if (!payload.loanId || !payload.dateKey || !payload.channel || !payload.status) {
      return jsonResponse({ error: "missing fields" }, 400);
    }
    const result = await ctx.runMutation(internal.loans.recordReminder, {
      loanId: payload.loanId as any,
      dateKey: payload.dateKey,
      channel: payload.channel,
      status: payload.status,
      detail: payload.detail,
    });
    return jsonResponse(result);
  }),
});

export default http;
