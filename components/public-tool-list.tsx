"use client";

import { Preloaded, usePreloadedQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

type Props = {
  preloaded: Preloaded<typeof api.tools.listPublic>;
};

export function PublicToolList({ preloaded }: Props) {
  const tools = usePreloadedQuery(preloaded);
  if (tools.length === 0) {
    return <p className="text-sm text-zinc-500">No tools listed yet.</p>;
  }
  return (
    <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {tools.map((t) => (
        <li
          key={t._id}
          className="rounded-md border border-zinc-200 bg-white p-4"
        >
          <div className="font-medium">{t.name}</div>
          <div className="text-xs text-zinc-500 mt-1 uppercase tracking-wide">{t.category}</div>
        </li>
      ))}
    </ul>
  );
}
