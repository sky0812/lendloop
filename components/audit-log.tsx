"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { History } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { ListSkeleton } from "@/components/ui/skeleton";

const tones: Record<string, "success" | "danger" | "warning" | "accent" | "neutral" | "muted"> = {
  "request.approved": "success",
  "request.declined": "danger",
  "tool.deleted_by_admin": "danger",
  "user.trusted": "accent",
  "user.untrusted": "warning",
  "reminder.sent": "warning",
  "reminder.error": "danger",
  "reminder.duplicate_ignored": "muted",
};

export function AuditLog() {
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const rows = useQuery(api.audit.list, isAuthenticated && me?.role === "admin" ? {} : "skip");
  if (!me || me.role !== "admin") return null;

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">Activity</h2>
        <p className="text-sm text-stone-500 mt-1">
          Last 50 state changes, written in the same transaction as the change. The log stores IDs, names are resolved when you read it.
        </p>
      </div>
      {rows === undefined ? (
        <ListSkeleton />
      ) : rows.length === 0 ? (
        <Empty icon={<History className="size-6" />} title="No activity yet" hint="Every approve, decline, return and admin action lands here." />
      ) : (
        <ul className="rounded-xl border border-stone-200 bg-white divide-y divide-stone-100">
          {rows.map((r) => (
            <li key={r._id} className="px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="text-xs text-stone-500 tabular-nums w-36 shrink-0">
                {new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              </span>
              <Badge tone={tones[r.action] ?? "neutral"}>{r.action}</Badge>
              <span className="text-stone-700">{r.actor}</span>
              {r.detail ? <span className="text-stone-500 truncate">{r.detail}</span> : null}
              <span className="ml-auto text-[11px] text-stone-400 font-mono truncate max-w-48">{r.targetId}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
