import { v } from "convex/values";
import { internalQuery } from "./_generated/server";

export const getDetail = internalQuery({
  args: {
    requestId: v.id("requests"),
    event: v.union(v.literal("created"), v.literal("approved"), v.literal("declined")),
  },
  handler: async (ctx, { requestId, event }) => {
    const req = await ctx.db.get(requestId);
    if (!req) return null;
    const [tool, recipient] = await Promise.all([
      ctx.db.get(req.toolId),
      ctx.db.get(event === "created" ? req.lenderUserId : req.borrowerUserId),
    ]);
    return {
      requestId: req._id,
      event,
      status: req.status,
      startDate: req.startDate,
      endDate: req.endDate,
      toolName: tool?.name ?? null,
      recipientEmail: recipient?.email ?? null,
    };
  },
});
