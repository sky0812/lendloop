"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { PackageCheck } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ReminderStrip } from "./reminder-strip";

export function MyBorrowedLoans() {
  const { isAuthenticated } = useConvexAuth();
  const data = useQuery(api.loans.listMine, isAuthenticated ? {} : "skip");
  const markReturned = useMutation(api.loans.markReturned);
  if (data === undefined) return <ListSkeleton />;
  if (data.borrowed.length === 0)
    return (
      <Empty
        icon={<PackageCheck className="size-6" />}
        title="Nothing borrowed"
        hint="Loans will appear here once a neighbor approves your request."
      />
    );
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ul className="flex flex-col gap-2">
      {data.borrowed.map((l) => {
        const overdue = l.status === "active" && l.endDate < today;
        return (
          <li
            key={l._id}
            className="rounded-xl border border-stone-200 bg-white p-4 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium text-stone-900 truncate">{l.tool?.name ?? "deleted tool"}</div>
                <div className="text-xs text-stone-500 mt-0.5">
                  {l.startDate} to {l.endDate} · from {l.lender?.name ?? "neighbor"}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge
                  tone={l.status === "returned" ? "neutral" : overdue ? "danger" : "success"}
                >
                  {l.status === "returned" ? "returned" : overdue ? "overdue" : "active"}
                </Badge>
                {l.status === "active" ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await markReturned({ loanId: l._id as Id<"loans"> });
                      } catch (e) {
                        alert(e instanceof Error ? e.message : String(e));
                      }
                    }}
                  >
                    mark returned
                  </Button>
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
