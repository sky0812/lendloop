import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { api } from "../convex/_generated/api";
import { daysFromNow, setup } from "./setup";

const SECRET = "test-secret";

beforeEach(() => {
  vi.stubEnv("LENDLOOP_WEBHOOK_SECRET", SECRET);
});

function signed(body: unknown, timestamp = Math.floor(Date.now() / 1000)) {
  const raw = JSON.stringify(body);
  const signature = createHmac("sha256", SECRET).update(`${timestamp}.${raw}`).digest("hex");
  return {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-lendloop-signature": signature,
      "x-lendloop-timestamp": String(timestamp),
    },
    body: raw,
  };
}

async function withOverdueLoan() {
  const ctx = await setup();
  const requestId = await ctx.asBart.mutation(api.requests.create, {
    toolId: ctx.drillId,
    startDate: daysFromNow(-5),
    endDate: daysFromNow(-2),
  });
  const loanId = await ctx.asAnna.mutation(api.requests.approve, { requestId });
  return { ...ctx, requestId, loanId };
}

describe("hmac", () => {
  test("unsigned request is rejected", async () => {
    const { t } = await setup();
    const res = await t.fetch("/r/overdue", { method: "POST", body: "{}" });
    expect(res.status).toBe(401);
  });

  test("tampered body is rejected", async () => {
    const { t } = await setup();
    const init = signed({ today: daysFromNow(0) });
    const res = await t.fetch("/r/overdue", { ...init, body: JSON.stringify({ today: "2000-01-01" }) });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "signature mismatch" });
  });

  test("replayed request older than 5 minutes is rejected", async () => {
    const { t } = await setup();
    const res = await t.fetch("/r/overdue", signed({ today: daysFromNow(0) }, Math.floor(Date.now() / 1000) - 600));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "timestamp outside tolerance" });
  });
});

describe("overdue reminders", () => {
  test("signed request gets overdue loans with only the fields the reminder needs", async () => {
    const { t, loanId } = await withOverdueLoan();
    const res = await t.fetch("/r/overdue", signed({ today: daysFromNow(0) }));
    expect(res.status).toBe(200);
    const { loans } = await res.json();
    expect(loans).toEqual([
      {
        loanId,
        toolName: "Drill",
        borrowerEmail: "bart@example.com",
        endDate: daysFromNow(-2),
        daysOverdue: 2,
      },
    ]);
  });

  test("write-back is idempotent per loan and day", async () => {
    const { t, loanId } = await withOverdueLoan();
    const body = { loanId, dateKey: daysFromNow(0), channel: "log", status: "sent", detail: "overdue 2d" };
    const first = await (await t.fetch("/r/reminder-sent", signed(body))).json();
    const second = await (await t.fetch("/r/reminder-sent", signed(body))).json();
    expect(first.duplicated).toBe(false);
    expect(second).toEqual({ duplicated: true, id: first.id });
    const { reminders, actions } = await t.run(async (ctx) => ({
      reminders: await ctx.db.query("reminderLog").collect(),
      actions: (await ctx.db.query("auditLog").collect()).map((a) => a.action),
    }));
    expect(reminders).toHaveLength(1);
    expect(actions).toContain("reminder.sent");
    expect(actions).toContain("reminder.duplicate_ignored");
  });
});

describe("request notification", () => {
  test("detail endpoint returns only the recipient of the event", async () => {
    const { t, requestId } = await withOverdueLoan();
    const created = await (await t.fetch("/r/request", signed({ requestId, event: "created" }))).json();
    const approved = await (await t.fetch("/r/request", signed({ requestId, event: "approved" }))).json();
    expect(created.recipientEmail).toBe("anna@example.com");
    expect(approved.recipientEmail).toBe("bart@example.com");
    expect(JSON.stringify(created)).not.toContain("bart@example.com");
    expect(JSON.stringify(approved)).not.toContain("anna@example.com");
  });

  test("unknown event is rejected", async () => {
    const { t, requestId } = await withOverdueLoan();
    const res = await t.fetch("/r/request", signed({ requestId, event: "deleted" }));
    expect(res.status).toBe(400);
  });
});
