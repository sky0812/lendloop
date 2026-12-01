"use client";

import { useConvexAuth, useQuery } from "convex/react";
import { Bell } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

type Props = { loanId: Id<"loans"> };

function timeAgo(ms: number): string {
  const diff = Date.now() - ms;
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 48) return `${hr}h ago`;
  const d = Math.round(hr / 24);
  return `${d}d ago`;
}

export function ReminderStrip({ loanId }: Props) {
  const { isAuthenticated } = useConvexAuth();
  const rows = useQuery(api.loans.recentReminders, isAuthenticated ? { loanId } : "skip");
  if (!rows || rows.length === 0) return null;
  const last = rows[0];
  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-stone-500 border-t border-stone-100 pt-2 -mt-1">
      <Bell className="size-3.5" />
      Reminder {last.status} via {last.channel} · {timeAgo(last.createdAt)}
    </div>
  );
}
