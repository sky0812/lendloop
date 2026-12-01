"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export function MyListings() {
  const { isAuthenticated } = useConvexAuth();
  const tools = useQuery(api.tools.myListings, isAuthenticated ? {} : "skip");
  const remove = useMutation(api.tools.remove);
  if (tools === undefined) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (tools.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        You have not listed any tools yet. Add one on the Browse page.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {tools.map((t) => (
        <li
          key={t._id}
          className="rounded-md border border-zinc-200 bg-white p-4 flex flex-col gap-1"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="font-medium">{t.name}</div>
              <div className="text-xs text-zinc-500 uppercase">{t.category}</div>
            </div>
            <button
              onClick={async () => {
                if (!confirm(`Delete "${t.name}"?`)) return;
                try {
                  await remove({ toolId: t._id as Id<"tools"> });
                } catch (e) {
                  alert(e instanceof Error ? e.message : String(e));
                }
              }}
              className="text-xs text-red-600 hover:underline"
            >
              delete
            </button>
          </div>
          <div className="text-xs text-zinc-500">condition: {t.condition}</div>
          <p className="text-sm text-zinc-700">{t.description}</p>
        </li>
      ))}
    </ul>
  );
}
