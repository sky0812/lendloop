"use client";

import { useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { BorrowDialog } from "./borrow-dialog";

type Props = { category?: string };

export function BrowseList({ category }: Props) {
  const { isAuthenticated } = useConvexAuth();
  const tools = useQuery(api.tools.listWithAvailability, isAuthenticated ? { category } : "skip");
  const [selected, setSelected] = useState<string | null>(null);
  if (tools === undefined) return <p className="text-sm text-zinc-500">Loading...</p>;
  if (tools.length === 0) return <p className="text-sm text-zinc-500">Nothing in this category.</p>;
  return (
    <>
      <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tools.map((t) => (
          <li key={t._id} className="rounded-md border border-zinc-200 bg-white p-4 flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="font-medium">{t.name}</div>
              <span
                className={`text-xs rounded-full px-2 py-0.5 ${
                  t.available ? "bg-green-100 text-green-800" : "bg-zinc-200 text-zinc-700"
                }`}
              >
                {t.available ? "available" : "on loan"}
              </span>
            </div>
            <div className="text-xs text-zinc-500 uppercase">{t.category}</div>
            <div className="text-xs text-zinc-500">condition: {t.condition}</div>
            <p className="text-sm text-zinc-700">{t.description}</p>
            <div className="text-xs text-zinc-500">
              from {t.owner.name}
              {t.owner.trusted ? (
                <span className="ml-1 rounded bg-amber-100 text-amber-900 px-1.5 py-0.5">trusted lender</span>
              ) : null}
            </div>
            <div className="mt-auto">
              <button
                disabled={!t.available}
                onClick={() => setSelected(t._id)}
                className="text-sm rounded-md bg-zinc-900 text-white px-3 py-1.5 hover:bg-zinc-700 disabled:bg-zinc-300 disabled:cursor-not-allowed"
              >
                Request to borrow
              </button>
            </div>
          </li>
        ))}
      </ul>
      {selected ? (
        <BorrowDialog toolId={selected} onClose={() => setSelected(null)} />
      ) : null}
    </>
  );
}
