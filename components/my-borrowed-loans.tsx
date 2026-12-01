"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { ReminderStrip } from "./reminder-strip";

export function MyBorrowedLoans() {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(api.loans.listMine, isAuthenticated ? {} : "skip");
  const markReturned = useMutation(api.loans.markReturned);
  if (data === undefined) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (data.borrowed.length === 0) return <p className="text-sm text-zinc-500">You are not borrowing anything.</p>;
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ul className="flex flex-col gap-2">
      {data.borrowed.map((l) => {
        const overdue = l.status === "active" && l.endDate < today;
        return (
          <li
            key={l._id}
            className="rounded-md border border-zinc-200 bg-white p-3 flex flex-col gap-1"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-medium">{l.tool?.name ?? "deleted tool"}</div>
                <div className="text-xs text-zinc-500">
                  {l.startDate} to {l.endDate} - from {l.lender?.name ?? "neighbor"}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`text-xs rounded-full px-2 py-0.5 ${
                    l.status === "returned"
                      ? "bg-zinc-200 text-zinc-700"
                      : overdue
                        ? "bg-red-100 text-red-800"
                        : "bg-green-100 text-green-800"
                  }`}
                >
                  {l.status === "returned" ? "returned" : overdue ? "overdue" : "active"}
                </span>
                {l.status === "active" ? (
                  <button
                    onClick={async () => {
                      try {
                        await markReturned({ loanId: l._id as Id<"loans"> });
                      } catch (e) {
                        alert(e instanceof Error ? e.message : String(e));
                      }
                    }}
                    className="text-xs text-zinc-700 hover:underline"
                  >
                    mark returned
                  </button>
                ) : null}
              </div>
            </div>
            <ReminderStrip loanId={l._id as Id<"loans">} />
          </li>
        );
      })}
    </ul>
  );
}
