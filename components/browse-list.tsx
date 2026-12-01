"use client";

import { useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { BadgeCheck, PackageOpen, User2 } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { BorrowDialog } from "./borrow-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { CardSkeleton } from "@/components/ui/skeleton";

type Props = { category?: string };

export function BrowseList({ category }: Props) {
  const { isAuthenticated } = useConvexAuth();
  const tools = useQuery(api.tools.listWithAvailability, isAuthenticated ? { category } : "skip");
  const [selected, setSelected] = useState<string | null>(null);
  if (tools === undefined) {
    return (
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <li key={i}>
            <CardSkeleton />
          </li>
        ))}
      </ul>
    );
  }
  if (tools.length === 0)
    return (
      <Empty
        icon={<PackageOpen className="size-6" />}
        title="Nothing in this category yet"
        hint="Try a different filter or list something yourself."
      />
    );
  return (
    <>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tools.map((t) => (
          <li
            key={t._id}
            className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-5 transition hover:border-amber-200 hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="font-medium text-stone-900 leading-tight">{t.name}</div>
              <Badge tone={t.available ? "success" : "neutral"}>
                {t.available ? "available" : "on loan"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="muted">{t.category}</Badge>
              <Badge tone="muted">condition: {t.condition}</Badge>
            </div>
            <p className="text-sm text-stone-600 line-clamp-3">{t.description}</p>
            <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
              <div className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                <User2 className="size-3.5" />
                {t.owner.name}
                {t.owner.trusted ? (
                  <Badge tone="accent" className="ml-1">
                    <BadgeCheck className="size-3" /> trusted
                  </Badge>
                ) : null}
              </div>
              <Button
                size="sm"
                disabled={!t.available}
                onClick={() => setSelected(t._id)}
              >
                Request
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {selected ? <BorrowDialog toolId={selected} onClose={() => setSelected(null)} /> : null}
    </>
  );
}
