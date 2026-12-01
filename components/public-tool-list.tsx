"use client";

import { Preloaded, usePreloadedQuery } from "convex/react";
import { PackageOpen } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Empty } from "@/components/ui/empty";
import { Badge } from "@/components/ui/badge";

type Props = {
  preloaded: Preloaded<typeof api.tools.listPublic>;
};

export function PublicToolList({ preloaded }: Props) {
  const tools = usePreloadedQuery(preloaded);
  if (tools.length === 0) {
    return (
      <Empty
        icon={<PackageOpen className="size-6" />}
        title="No tools listed yet"
        hint="Sign in and be the first to share something with the neighborhood."
      />
    );
  }
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {tools.map((t) => (
        <li
          key={t._id}
          className="group rounded-xl border border-stone-200 bg-white p-5 transition hover:border-amber-200 hover:shadow-sm"
        >
          <div className="font-medium text-stone-900">{t.name}</div>
          <div className="mt-2">
            <Badge tone="muted">{t.category}</Badge>
          </div>
        </li>
      ))}
    </ul>
  );
}
