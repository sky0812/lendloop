import { v } from "convex/values";
import { mutation, query, internalQuery, internalMutation, QueryCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";
import { publicUser, requireAdmin, requireUser } from "./users";
import { audit } from "./audit";

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const borrowed = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerUserId", me._id))
      .order("desc")
      .take(100);
    const lent = await ctx.db
      .query("loans")
      .withIndex("by_lender", (q) => q.eq("lenderUserId", me._id))
      .order("desc")
      .take(100);
    return {
      borrowed: await hydrate(ctx, borrowed),
      lent: await hydrate(ctx, lent),
    };
  },
});

export const listAllForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("loans").order("desc").take(500);
    return await hydrate(ctx, rows);
  },
});

async function hydrate(ctx: QueryCtx, rows: Doc<"loans">[]) {
  return await Promise.all(
    rows.map(async (l) => ({
      ...l,
      tool: await ctx.db.get(l.toolId),
      borrower: publicUser(await ctx.db.get(l.borrowerUserId)),
      lender: publicUser(await ctx.db.get(l.lenderUserId)),
    })),
  );
}

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const me = await requireUser(ctx);
    const loan = await ctx.db.get(loanId);
    if (!loan) throw new Error("loan not found");
    if (loan.lenderUserId !== me._id && loan.borrowerUserId !== me._id) throw new Error("not your loan");
    if (loan.status === "returned") return;
    await ctx.db.patch(loanId, { status: "returned", returnedAt: Date.now() });
    await audit(ctx, me._id, "loan.returned", loanId);
  },
});

export const listOverdue = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const todayMs = Date.parse(today + "T00:00:00Z");
    if (!Number.isFinite(todayMs)) throw new Error("bad today");
    const active = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const overdue = active.filter((l) => Date.parse(l.endDate + "T00:00:00Z") < todayMs);
    const out = [] as Array<{
      loanId: typeof overdue[number]["_id"];
      toolName: string;
      borrowerEmail: string | null;
      endDate: string;
      daysOverdue: number;
    }>;
    for (const l of overdue) {
      const [tool, borrower] = await Promise.all([ctx.db.get(l.toolId), ctx.db.get(l.borrowerUserId)]);
      if (!tool || !borrower) continue;
      out.push({
        loanId: l._id,
        toolName: tool.name,
        borrowerEmail: borrower.email ?? null,
        endDate: l.endDate,
        daysOverdue: Math.floor((todayMs - Date.parse(l.endDate + "T00:00:00Z")) / (1000 * 60 * 60 * 24)),
      });
    }
    return out;
  },
});

export const recordReminder = internalMutation({
  args: {
    loanId: v.id("loans"),
    dateKey: v.string(),
    channel: v.string(),
    status: v.union(v.literal("sent"), v.literal("error")),
    detail: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("reminderLog")
      .withIndex("by_loan_date", (q) => q.eq("loanId", args.loanId).eq("dateKey", args.dateKey))
      .unique();
    if (existing) {
      await audit(ctx, null, "reminder.duplicate_ignored", args.loanId, args.dateKey);
      return { duplicated: true, id: existing._id };
    }
    const id = await ctx.db.insert("reminderLog", {
      loanId: args.loanId,
      dateKey: args.dateKey,
      channel: args.channel,
      status: args.status,
      detail: args.detail,
      createdAt: Date.now(),
    });
    await audit(ctx, null, `reminder.${args.status}`, args.loanId, args.dateKey);
    return { duplicated: false, id };
  },
});

export const recentReminders = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const me = await requireUser(ctx);
    const loan = await ctx.db.get(loanId);
    if (!loan) return [];
    if (loan.borrowerUserId !== me._id && loan.lenderUserId !== me._id && me.role !== "admin") return [];
    const rows = await ctx.db
      .query("reminderLog")
      .withIndex("by_loan_date", (q) => q.eq("loanId", loanId))
      .order("desc")
      .take(10);
    return rows;
  },
});
