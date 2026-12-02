import { describe, expect, test } from "vitest";
import { api } from "../convex/_generated/api";
import { daysFromNow, setup } from "./setup";

describe("public access", () => {
  test("public list shows name and category only", async () => {
    const { t } = await setup();
    const rows = await t.query(api.tools.listPublic, {});
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]).sort()).toEqual(["_id", "category", "name"]);
  });

  test("signed out users cannot see owners or availability", async () => {
    const { t } = await setup();
    await expect(t.query(api.tools.listWithAvailability, {})).rejects.toThrow("not authenticated");
  });
});

describe("listings", () => {
  test("users cannot edit or delete someone else's tool", async () => {
    const { asBart, drillId } = await setup();
    await expect(asBart.mutation(api.tools.update, { toolId: drillId, name: "Mine now" })).rejects.toThrow(
      "not your tool",
    );
    await expect(asBart.mutation(api.tools.remove, { toolId: drillId })).rejects.toThrow("not your tool");
  });

  test("admin can delete any listing and it is audited", async () => {
    const { t, asAdmin, adminId, drillId } = await setup();
    await asAdmin.mutation(api.tools.adminRemove, { toolId: drillId });
    const { tool, log } = await t.run(async (ctx) => ({
      tool: await ctx.db.get(drillId),
      log: await ctx.db.query("auditLog").collect(),
    }));
    expect(tool).toBeNull();
    expect(log).toMatchObject([{ action: "tool.deleted_by_admin", actorUserId: adminId, targetId: drillId }]);
  });

  test("admin-only functions reject regular users", async () => {
    const { asAnna, annaId, drillId } = await setup();
    await expect(asAnna.mutation(api.tools.adminRemove, { toolId: drillId })).rejects.toThrow("admin only");
    await expect(asAnna.mutation(api.users.markTrusted, { userId: annaId, trusted: true })).rejects.toThrow(
      "admin only",
    );
    await expect(asAnna.query(api.loans.listAllForAdmin, {})).rejects.toThrow("admin only");
    await expect(asAnna.query(api.audit.list, {})).rejects.toThrow("admin only");
  });
});

describe("borrowing", () => {
  test("cannot borrow your own tool", async () => {
    const { asAnna, drillId } = await setup();
    await expect(
      asAnna.mutation(api.requests.create, { toolId: drillId, startDate: daysFromNow(1), endDate: daysFromNow(2) }),
    ).rejects.toThrow("cannot borrow your own tool");
  });

  test("only the lender can approve, not the borrower and not an admin", async () => {
    const { asAnna, asBart, asAdmin, drillId } = await setup();
    const requestId = await asBart.mutation(api.requests.create, {
      toolId: drillId,
      startDate: daysFromNow(1),
      endDate: daysFromNow(2),
    });
    await expect(asBart.mutation(api.requests.approve, { requestId })).rejects.toThrow("not your tool");
    await expect(asAdmin.mutation(api.requests.approve, { requestId })).rejects.toThrow("not your tool");
    await expect(asAnna.mutation(api.requests.approve, { requestId })).resolves.toBeTruthy();
  });

  test("a tool that is lent out cannot be approved twice", async () => {
    const { asAnna, asBart, asAdmin, drillId } = await setup();
    const range = { toolId: drillId, startDate: daysFromNow(1), endDate: daysFromNow(2) };
    const first = await asBart.mutation(api.requests.create, range);
    const second = await asAdmin.mutation(api.requests.create, range);
    await asAnna.mutation(api.requests.approve, { requestId: first });
    await expect(asAnna.mutation(api.requests.approve, { requestId: second })).rejects.toThrow(
      "tool already lent out",
    );
  });

  test("only the lender or borrower can mark a loan returned", async () => {
    const { asAnna, asBart, asAdmin, drillId } = await setup();
    const requestId = await asBart.mutation(api.requests.create, {
      toolId: drillId,
      startDate: daysFromNow(1),
      endDate: daysFromNow(2),
    });
    const loanId = await asAnna.mutation(api.requests.approve, { requestId });
    await expect(asAdmin.mutation(api.loans.markReturned, { loanId })).rejects.toThrow("not your loan");
    await asBart.mutation(api.loans.markReturned, { loanId });
  });

  test("request views never expose other users' email or role", async () => {
    const { asAnna, asBart, drillId } = await setup();
    await asBart.mutation(api.requests.create, { toolId: drillId, startDate: daysFromNow(1), endDate: daysFromNow(2) });
    const [incoming] = await asAnna.query(api.requests.listIncoming, {});
    expect(Object.keys(incoming.borrower!).sort()).toEqual(["_id", "name", "trusted"]);
    expect(Object.keys(incoming.lender!).sort()).toEqual(["_id", "name", "trusted"]);
  });
});
