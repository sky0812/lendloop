import { convexTest } from "convex-test";
import schema from "../convex/schema";

export async function setup() {
  const t = convexTest(schema);
  const ids = await t.run(async (ctx) => {
    const user = (clerkId: string, role: "user" | "admin") =>
      ctx.db.insert("users", {
        clerkId,
        name: clerkId,
        email: `${clerkId}@example.com`,
        role,
        trusted: false,
        createdAt: Date.now(),
      });
    const adminId = await user("admin", "admin");
    const annaId = await user("anna", "user");
    const bartId = await user("bart", "user");
    const drillId = await ctx.db.insert("tools", {
      ownerUserId: annaId,
      name: "Drill",
      category: "power tools",
      condition: "good",
      description: "",
      createdAt: Date.now(),
    });
    return { adminId, annaId, bartId, drillId };
  });
  return {
    t,
    ...ids,
    asAdmin: t.withIdentity({ subject: "admin" }),
    asAnna: t.withIdentity({ subject: "anna" }),
    asBart: t.withIdentity({ subject: "bart" }),
  };
}

export function daysFromNow(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
