"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { ShieldCheck, Trash2, Star, StarOff } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListSkeleton } from "@/components/ui/skeleton";

export function AdminPanel() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const loans = useQuery(
    api.loans.listAllForAdmin,
    isAuthenticated && me?.role === "admin" ? {} : "skip",
  );
  const adminRemove = useMutation(api.tools.adminRemove);
  const markTrusted = useMutation(api.users.markTrusted);

  if (me === undefined) return <ListSkeleton />;
  if (!me || me.role !== "admin") {
    return (
      <Empty
        icon={<ShieldCheck className="size-6" />}
        title="Not an admin"
        hint="You are signed in as a regular user. The server rejects admin actions. Set your role to admin in the Convex dashboard to unlock this view."
      />
    );
  }
  if (loans === undefined) return <ListSkeleton />;
  if (loans.length === 0)
    return <Empty icon={<ShieldCheck className="size-6" />} title="No loans yet" hint="Nothing to moderate." />;

  return (
    <ul className="flex flex-col gap-2">
      {loans.map((l) => (
        <li
          key={l._id}
          className="rounded-xl border border-stone-200 bg-white p-4 flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="font-medium text-stone-900 truncate">{l.tool?.name ?? "deleted tool"}</div>
            <div className="text-xs text-stone-500 mt-0.5">
              {l.startDate} to {l.endDate} · lender {l.lender?.name ?? "?"} → borrower {l.borrower?.name ?? "?"}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge tone={l.status === "returned" ? "neutral" : "success"}>{l.status}</Badge>
            {l.tool ? (
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  if (!confirm(`Admin-delete "${l.tool?.name}"?`)) return;
                  try {
                    await adminRemove({ toolId: l.tool!._id as Id<"tools"> });
                  } catch (e) {
                    alert(e instanceof Error ? e.message : String(e));
                  }
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            ) : null}
            {l.lender ? (
              <Button
                size="sm"
                variant="secondary"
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
              >
                {l.lender.trusted ? <StarOff className="size-4" /> : <Star className="size-4" />}
                {l.lender.trusted ? "untrust" : "trust"}
              </Button>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
