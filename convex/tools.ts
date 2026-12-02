import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./users";
import { audit } from "./audit";

export const listPublic = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    const tools = category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", category))
          .collect()
      : await ctx.db.query("tools").collect();
    return tools.map((t) => ({ _id: t._id, name: t.name, category: t.category }));
  },
});

export const listWithAvailability = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    await requireUser(ctx);
    const tools = category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", category))
          .collect()
      : await ctx.db.query("tools").collect();
    const activeLoans = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "active"))
      .collect();
    const lentIds = new Set(activeLoans.map((l) => l.toolId));
    const owners = new Map(
      (await Promise.all(tools.map((t) => ctx.db.get(t.ownerUserId)))).flatMap((u) =>
        u ? [[u._id, { name: u.name ?? "neighbor", trusted: u.trusted }] as const] : [],
      ),
    );
    return tools.map((t) => ({
      _id: t._id,
      name: t.name,
      category: t.category,
      condition: t.condition,
      description: t.description,
      available: !lentIds.has(t._id),
      owner: owners.get(t.ownerUserId) ?? { name: "neighbor", trusted: false },
    }));
  },
});

export const myListings = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerUserId", me._id))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const me = await requireUser(ctx);
    const name = args.name.trim();
    if (name.length < 2 || name.length > 80) throw new Error("name length 2..80");
    if (args.category.length > 40) throw new Error("category too long");
    if (args.condition.length > 40) throw new Error("condition too long");
    if (args.description.length > 500) throw new Error("description too long");
    const toolId = await ctx.db.insert("tools", {
      ownerUserId: me._id,
      name,
      category: args.category,
      condition: args.condition,
      description: args.description,
      createdAt: Date.now(),
    });
    await audit(ctx, me._id, "tool.created", toolId, name);
    return toolId;
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.optional(v.string()),
    category: v.optional(v.string()),
    condition: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, { toolId, ...patch }) => {
    const me = await requireUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new Error("tool not found");
    if (tool.ownerUserId !== me._id) throw new Error("not your tool");
    await ctx.db.patch(toolId, patch);
    await audit(ctx, me._id, "tool.updated", toolId, Object.keys(patch).join(", "));
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const me = await requireUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) return;
    const isAdmin = me.role === "admin";
    if (!isAdmin && tool.ownerUserId !== me._id) throw new Error("not your tool");
    const activeLoan = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    if (activeLoan) throw new Error("tool is currently lent out");
    await ctx.db.delete(toolId);
    await audit(ctx, me._id, tool.ownerUserId === me._id ? "tool.deleted" : "tool.deleted_by_admin", toolId, tool.name);
  },
});

export const adminRemove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const admin = await requireAdmin(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) return;
    const activeLoan = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", toolId))
      .filter((q) => q.eq(q.field("status"), "active"))
      .first();
    if (activeLoan) throw new Error("tool is currently lent out");
    await ctx.db.delete(toolId);
    await audit(ctx, admin._id, "tool.deleted_by_admin", toolId, tool.name);
  },
});
