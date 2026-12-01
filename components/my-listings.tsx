"use client";

import Link from "next/link";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Hammer, Plus, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { ListSkeleton } from "@/components/ui/skeleton";

export function MyListings() {
  const { isAuthenticated } = useConvexAuth();
  const tools = useQuery(api.tools.myListings, isAuthenticated ? {} : "skip");
  const remove = useMutation(api.tools.remove);
  if (tools === undefined) return <ListSkeleton />;
  if (tools.length === 0) {
    return (
      <Empty
        icon={<Hammer className="size-6" />}
        title="You have not listed anything yet"
        hint="Share a tool from your garage. Takes 10 seconds."
        action={
          <Link href="/listings/new">
            <Button>
              <Plus className="size-4" /> List a tool
            </Button>
          </Link>
        }
      />
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {tools.map((t) => (
        <li
          key={t._id}
          className="rounded-xl border border-stone-200 bg-white p-4 flex items-start justify-between gap-3"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="font-medium text-stone-900">{t.name}</div>
              <Badge tone="muted">{t.category}</Badge>
              <Badge tone="muted">{t.condition}</Badge>
            </div>
            {t.description ? (
              <p className="text-sm text-stone-600 mt-1 line-clamp-2">{t.description}</p>
            ) : null}
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if (!confirm(`Delete "${t.name}"?`)) return;
              try {
                await remove({ toolId: t._id as Id<"tools"> });
              } catch (e) {
                alert(e instanceof Error ? e.message : String(e));
              }
            }}
          >
            <Trash2 className="size-4" /> delete
          </Button>
        </li>
      ))}
    </ul>
  );
}
