import { query, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { requireAdmin } from "./users";

export async function audit(
  ctx: MutationCtx,
  actorUserId: Id<"users"> | null,
  action: string,
  targetId: string,
  detail?: string,
) {
  await ctx.db.insert("auditLog", {
    actorUserId: actorUserId ?? undefined,
    action,
    targetId,
    detail,
    createdAt: Date.now(),
  });
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("auditLog").order("desc").take(50);
    return await Promise.all(
      rows.map(async (r) => {
        const actor = r.actorUserId ? await ctx.db.get(r.actorUserId) : null;
        return {
          _id: r._id,
          action: r.action,
          targetId: r.targetId,
          detail: r.detail ?? null,
          createdAt: r.createdAt,
          actor: r.actorUserId ? (actor?.name ?? actor?.email ?? "deleted user") : "n8n",
        };
      }),
    );
  },
});
