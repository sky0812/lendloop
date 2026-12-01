"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Inbox } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListSkeleton } from "@/components/ui/skeleton";

const STATUS_TONE: Record<string, "warning" | "success" | "danger" | "neutral"> = {
  pending: "warning",
  approved: "success",
  declined: "danger",
  cancelled: "neutral",
};

export function IncomingRequests() {
  const { isAuthenticated } = useConvexAuth();
  const rows = useQuery(api.requests.listIncoming, isAuthenticated ? {} : "skip");
  const approve = useMutation(api.requests.approve);
  const decline = useMutation(api.requests.decline);
  if (rows === undefined) return <ListSkeleton />;
  if (rows.length === 0)
    return (
      <Empty
        icon={<Inbox className="size-6" />}
        title="No one asked yet"
        hint="When a neighbor requests one of your tools, it will appear here."
      />
    );
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((r) => (
        <li
          key={r._id}
          className="rounded-xl border border-stone-200 bg-white p-4 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="font-medium text-stone-900 truncate">{r.tool?.name ?? "deleted tool"}</div>
            <div className="text-xs text-stone-500 mt-0.5">
              {r.startDate} to {r.endDate} · from {r.borrower?.name ?? "neighbor"}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge tone={STATUS_TONE[r.status] ?? "neutral"}>{r.status}</Badge>
            {r.status === "pending" ? (
              <>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      await approve({ requestId: r._id as Id<"requests"> });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                >
                  approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    try {
                      await decline({ requestId: r._id as Id<"requests"> });
                    } catch (e) {
                      alert(e instanceof Error ? e.message : String(e));
                    }
                  }}
                >
                  decline
                </Button>
              </>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
