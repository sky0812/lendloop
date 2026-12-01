"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-100 text-amber-900",
  approved: "bg-green-100 text-green-900",
  declined: "bg-red-100 text-red-900",
  cancelled: "bg-zinc-200 text-zinc-700",
};

export function IncomingRequests() {
  const { isAuthenticated } = useConvexAuth();
  const rows = useQuery(api.requests.listIncoming, isAuthenticated ? {} : "skip");
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  if (rows === undefined) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (rows.length === 0) return <p className="text-sm text-zinc-500">No one asked to borrow yet.</p>;
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li
          key={r._id}
          className="rounded-md border border-zinc-200 bg-white p-3 flex items-center justify-between gap-3"
        >
          <div>
            <div className="font-medium">{r.tool?.name ?? "deleted tool"}</div>
            <div className="text-xs text-zinc-500">
              {r.startDate} to {r.endDate} - from {r.borrower?.name ?? "neighbor"}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs rounded-full px-2 py-0.5 ${STATUS_COLORS[r.status]}`}>
              {r.status}
            </span>
            {r.status === "pending" ? (
              <>
                <button
                  onClick={async () => {
                    try {
                      await approve({ requestId: r._id as Id<"requests"> });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                  className="text-xs text-green-700 hover:underline"
                >
                  approve
                </button>
                <button
                  onClick={async () => {
                    try {
                      await decline({ requestId: r._id as Id<"requests"> });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                  className="text-xs text-red-700 hover:underline"
                >
                  decline
                </button>
              </>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
