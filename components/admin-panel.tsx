"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export function AdminPanel() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const loans = useQuery(
    api.loans.listAllForAdmin,
    isAuthenticated && me?.role === "admin" ? {} : "skip",
  );
  const adminRemove = useMutation(api.tools.adminRemove);
  const markTrusted = useMutation(api.users.markTrusted);

  if (me === undefined) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (!me || me.role !== "admin") {
    return (
      <p className="text-sm text-zinc-500">
        You are signed in as a regular user. The server will reject admin actions.
      </p>
    );
  }
  if (loans === undefined) return <p className="text-sm text-zinc-500">Loading loans...</p>;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-medium">All loans</h2>
      <ul className="flex flex-col gap-2">
        {loans.map((l) => (
          <li
            key={l._id}
            className="rounded-md border border-zinc-200 bg-white p-3 flex items-center justify-between gap-3"
          >
            <div>
              <div className="font-medium">{l.tool?.name ?? "deleted tool"}</div>
              <div className="text-xs text-zinc-500">
                {l.startDate} to {l.endDate} - {l.status} - lender {l.lender?.name ?? "?"} to borrower {l.borrower?.name ?? "?"}
              </div>
            </div>
            <div className="flex items-center gap-3">
              {l.tool ? (
                <button
                  onClick={async () => {
                    if (!confirm(`Admin-delete "${l.tool?.name}"?`)) return;
                    try {
                      await adminRemove({ toolId: l.tool._id as Id<"tools"> });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                  className="text-xs text-red-600 hover:underline"
                >
                  delete tool
                </button>
              ) : null}
              {l.lender ? (
                <button
                  onClick={async () => {
                    try {
                      await markTrusted({
                        userId: l.lender!._id as Id<"users">,
                        trusted: !l.lender!.trusted,
                      });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                  className="text-xs text-amber-700 hover:underline"
                >
                  {l.lender.trusted ? "unmark trusted" : "mark trusted"}
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
