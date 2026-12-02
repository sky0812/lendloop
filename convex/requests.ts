import { v } from "convex/values";
import { mutation, query, QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import { publicUser, requireUser } from "./users";
import { audit } from "./audit";
import { Doc } from "./_generated/dataModel";

function parseDate(s: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("date must be YYYY-MM-DD");
  const t = Date.parse(s + "T00:00:00Z");
  if (!Number.isFinite(t)) throw new Error("invalid date");
  return t;
}

export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const me = await requireUser(ctx);
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    if (end < start) throw new Error("endDate before startDate");
    if (end - start > 1000 * 60 * 60 * 24 * 60) throw new Error("max 60 days");
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new Error("tool not found");
    if (tool.ownerUserId === me._id) throw new Error("cannot borrow your own tool");
    const requestId = await ctx.db.insert("requests", {
      toolId,
      borrowerUserId: me._id,
      lenderUserId: tool.ownerUserId,
      startDate,
      endDate,
      status: "pending",
      createdAt: Date.now(),
    });
    await audit(ctx, me._id, "request.created", requestId, `${startDate} to ${endDate}`);
    await ctx.scheduler.runAfter(0, internal.notify.sendRequestNotification, {
      requestId,
      event: "created",
    });
    return requestId;
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const rows = await ctx.db
      .query("requests")
      .withIndex("by_borrower", (q) => q.eq("borrowerUserId", me._id))
      .order("desc")
      .take(100);
    return await hydrate(ctx, rows);
  },
});

export const listIncoming = query({
  args: { status: v.optional(v.string()) },
  handler: async (ctx, { status }) => {
    const me = await requireUser(ctx);
    const rows = status
      ? await ctx.db
          .query("requests")
          .withIndex("by_lender_status", (q) =>
            q.eq("lenderUserId", me._id).eq("status", status as "pending" | "approved" | "declined" | "cancelled"),
          )
          .order("desc")
          .take(100)
      : await ctx.db
          .query("requests")
          .withIndex("by_lender", (q) => q.eq("lenderUserId", me._id))
          .order("desc")
          .take(100);
    return await hydrate(ctx, rows);
  },
});

async function hydrate(ctx: QueryCtx, rows: Doc<"requests">[]) {
  return await Promise.all(
    rows.map(async (r) => ({
      ...r,
      tool: await ctx.db.get(r.toolId),
      borrower: publicUser(await ctx.db.get(r.borrowerUserId)),
      lender: publicUser(await ctx.db.get(r.lenderUserId)),
    })),
  );
}

export const approve = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) throw new Error("request not found");
    if (req.lenderUserId !== me._id) throw new Error("not your tool");
    if (req.status !== "pending") throw new Error("already decided");
    const conflict = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", req.toolId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    if (conflict) throw new Error("tool already lent out");
    await ctx.db.patch(requestId, { status: "approved", decidedAt: Date.now() });
    const loanId = await ctx.db.insert("loans", {
      toolId: req.toolId,
      borrowerUserId: req.borrowerUserId,
      lenderUserId: req.lenderUserId,
      requestId,
      startDate: req.startDate,
      endDate: req.endDate,
      status: "active",
      createdAt: Date.now(),
    });
    await audit(ctx, me._id, "request.approved", requestId, `loan ${loanId}`);
    await ctx.scheduler.runAfter(0, internal.notify.sendRequestNotification, {
      requestId,
      event: "approved",
    });
    return loanId;
  },
});

export const decline = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) throw new Error("request not found");
    if (req.lenderUserId !== me._id) throw new Error("not your tool");
    if (req.status !== "pending") throw new Error("already decided");
    await ctx.db.patch(requestId, { status: "declined", decidedAt: Date.now() });
    await audit(ctx, me._id, "request.declined", requestId);
    await ctx.scheduler.runAfter(0, internal.notify.sendRequestNotification, {
      requestId,
      event: "declined",
    });
  },
});

export const cancel = mutation({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const me = await requireUser(ctx);
    const req = await ctx.db.get(requestId);
    if (!req) throw new Error("request not found");
    if (req.borrowerUserId !== me._id) throw new Error("not your request");
    if (req.status !== "pending") throw new Error("already decided");
    await ctx.db.patch(requestId, { status: "cancelled", decidedAt: Date.now() });
    await audit(ctx, me._id, "request.cancelled", requestId);
  },
});
