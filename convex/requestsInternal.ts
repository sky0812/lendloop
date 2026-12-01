import { v } from "convex/values";
import { internalQuery } from "./_generated/server";

export const getDetail = internalQuery({
  args: { requestId: v.id("requests") },
  handler: async (ctx, { requestId }) => {
    const req = await ctx.db.get(requestId);
    if (!req) return null;
    const [tool, borrower, lender] = await Promise.all([
      ctx.db.get(req.toolId),
      ctx.db.get(req.borrowerUserId),
      ctx.db.get(req.lenderUserId),
    ]);
    return {
      requestId: req._id,
      status: req.status,
      startDate: req.startDate,
      endDate: req.endDate,
      tool: tool ? { id: tool._id, name: tool.name, category: tool.category } : null,
      borrower: borrower
        ? { id: borrower._id, name: borrower.name ?? null, email: borrower.email ?? null }
        : null,
      lender: lender
        ? { id: lender._id, name: lender.name ?? null, email: lender.email ?? null }
        : null,
    };
  },
});
