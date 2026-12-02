import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";

function daysFromNow(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const run = internalMutation({
  args: { clerkIds: v.optional(v.record(v.string(), v.string())) },
  handler: async (ctx, { clerkIds }) => {
    const admin = await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("role"), "admin"))
      .first();
    if (!admin) {
      throw new Error("no admin user found; sign in once and set role=admin in dashboard, then re-run seed");
    }

    for (const u of await ctx.db.query("users").collect()) {
      if (u._id !== admin._id) await ctx.db.delete(u._id);
    }
    for (const t of await ctx.db.query("tools").collect()) await ctx.db.delete(t._id);
    for (const r of await ctx.db.query("requests").collect()) await ctx.db.delete(r._id);
    for (const l of await ctx.db.query("loans").collect()) await ctx.db.delete(l._id);
    for (const r of await ctx.db.query("reminderLog").collect()) await ctx.db.delete(r._id);
    for (const a of await ctx.db.query("auditLog").collect()) await ctx.db.delete(a._id);

    const neighbors: Record<string, Id<"users">> = {};
    const seedUsers = [
      { key: "anna", name: "Anna Kowalska", email: "anna+clerk_test@example.com", trusted: true },
      { key: "bartek", name: "Bartek Nowak", email: "bartek+clerk_test@example.com", trusted: false },
      { key: "celina", name: "Celina Lis", email: "celina+clerk_test@example.com", trusted: false },
    ];
    for (const u of seedUsers) {
      neighbors[u.key] = await ctx.db.insert("users", {
        clerkId: clerkIds?.[u.key] ?? `seed_${u.key}`,
        email: u.email,
        name: u.name,
        role: "user",
        trusted: u.trusted,
        createdAt: Date.now(),
      });
    }

    const tools: Record<string, Id<"tools">> = {};
    const seedTools: Array<{
      key: string;
      owner: Id<"users">;
      name: string;
      category: string;
      condition: string;
      description: string;
    }> = [
      {
        key: "driver",
        owner: neighbors.anna,
        name: "DeWalt 20V impact driver",
        category: "power tools",
        condition: "good",
        description: "Battery holds about 40 minutes. Comes with two 1/4\" hex bits.",
      },
      {
        key: "hose",
        owner: neighbors.anna,
        name: "25m garden hose + reel",
        category: "garden",
        condition: "excellent",
        description: "Kink-free, with brass fittings.",
      },
      {
        key: "mixer",
        owner: neighbors.bartek,
        name: "KitchenAid stand mixer",
        category: "kitchen",
        condition: "good",
        description: "5qt bowl, dough hook and whisk. Heavy.",
      },
      {
        key: "tent",
        owner: neighbors.bartek,
        name: "4-person dome tent",
        category: "camping",
        condition: "fair",
        description: "One pole sleeve is patched. Rainfly works.",
      },
      {
        key: "washer",
        owner: neighbors.celina,
        name: "Karcher pressure washer",
        category: "cleaning",
        condition: "good",
        description: "Patio cleaner attachment included. Needs a garden tap.",
      },
      {
        key: "mower",
        owner: admin._id,
        name: "Electric lawn mower",
        category: "garden",
        condition: "excellent",
        description: "Corded, 1800W. 10m cable.",
      },
      {
        key: "drill",
        owner: admin._id,
        name: "Bosch hammer drill",
        category: "power tools",
        condition: "good",
        description: "SDS-plus, 2 chisel bits, carrying case.",
      },
    ];
    for (const t of seedTools) {
      tools[t.key] = await ctx.db.insert("tools", {
        ownerUserId: t.owner,
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        createdAt: Date.now(),
      });
    }

    const pendingFromAdmin = await ctx.db.insert("requests", {
      toolId: tools.driver,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.anna,
      startDate: daysFromNow(2),
      endDate: daysFromNow(5),
      status: "pending",
      createdAt: Date.now() - 1000 * 60 * 60 * 2,
    });

    const approvedByAnna = await ctx.db.insert("requests", {
      toolId: tools.hose,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.anna,
      startDate: daysFromNow(-10),
      endDate: daysFromNow(-3),
      status: "approved",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 11,
      decidedAt: Date.now() - 1000 * 60 * 60 * 24 * 11,
    });
    const overdueLoan = await ctx.db.insert("loans", {
      toolId: tools.hose,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.anna,
      requestId: approvedByAnna,
      startDate: daysFromNow(-10),
      endDate: daysFromNow(-3),
      status: "active",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 11,
    });
    await ctx.db.insert("reminderLog", {
      loanId: overdueLoan,
      dateKey: daysFromNow(-1),
      channel: "log",
      status: "sent",
      detail: "overdue 2d",
      createdAt: Date.now() - 1000 * 60 * 60 * 20,
    });

    const approvedByBartek = await ctx.db.insert("requests", {
      toolId: tools.tent,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.bartek,
      startDate: daysFromNow(1),
      endDate: daysFromNow(6),
      status: "approved",
      createdAt: Date.now() - 1000 * 60 * 60 * 5,
      decidedAt: Date.now() - 1000 * 60 * 60 * 4,
    });
    await ctx.db.insert("loans", {
      toolId: tools.tent,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.bartek,
      requestId: approvedByBartek,
      startDate: daysFromNow(1),
      endDate: daysFromNow(6),
      status: "active",
      createdAt: Date.now() - 1000 * 60 * 60 * 4,
    });

    const returnedRequest = await ctx.db.insert("requests", {
      toolId: tools.mixer,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.bartek,
      startDate: daysFromNow(-20),
      endDate: daysFromNow(-15),
      status: "approved",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 21,
      decidedAt: Date.now() - 1000 * 60 * 60 * 24 * 21,
    });
    await ctx.db.insert("loans", {
      toolId: tools.mixer,
      borrowerUserId: admin._id,
      lenderUserId: neighbors.bartek,
      requestId: returnedRequest,
      startDate: daysFromNow(-20),
      endDate: daysFromNow(-15),
      status: "returned",
      returnedAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 21,
    });

    await ctx.db.insert("requests", {
      toolId: tools.mower,
      borrowerUserId: neighbors.anna,
      lenderUserId: admin._id,
      startDate: daysFromNow(3),
      endDate: daysFromNow(4),
      status: "pending",
      createdAt: Date.now() - 1000 * 60 * 30,
    });

    await ctx.db.insert("requests", {
      toolId: tools.drill,
      borrowerUserId: neighbors.celina,
      lenderUserId: admin._id,
      startDate: daysFromNow(-5),
      endDate: daysFromNow(-3),
      status: "declined",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
      decidedAt: Date.now() - 1000 * 60 * 60 * 24 * 5,
    });

    const lentOutApproval = await ctx.db.insert("requests", {
      toolId: tools.drill,
      borrowerUserId: neighbors.bartek,
      lenderUserId: admin._id,
      startDate: daysFromNow(-4),
      endDate: daysFromNow(2),
      status: "approved",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
      decidedAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
    });
    await ctx.db.insert("loans", {
      toolId: tools.drill,
      borrowerUserId: neighbors.bartek,
      lenderUserId: admin._id,
      requestId: lentOutApproval,
      startDate: daysFromNow(-4),
      endDate: daysFromNow(2),
      status: "active",
      createdAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
    });

    return {
      admin: admin.email,
      users: Object.keys(neighbors).length + 1,
      tools: Object.keys(tools).length,
      summary:
        "seeded 3 neighbors + admin's 2 tools, 1 pending outbound request, 1 overdue loan w/ reminder, 1 active loan, 1 returned loan, 1 incoming pending request, 1 declined incoming, 1 active loan of admin's drill to Bartek",
    };
  },
});
