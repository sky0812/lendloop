"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const CATEGORIES = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "automotive",
  "cleaning",
  "other",
];

export function CategoryFilter() {
  const pathname = usePathname();
  const params = useSearchParams();
  const active = params.get("category");
  const build = (cat: string | null) => {
    const q = new URLSearchParams(params.toString());
    if (cat === null) q.delete("category");
    else q.set("category", cat);
    const s = q.toString();
    return s ? `${pathname}?${s}` : pathname;
  };
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <Link
        href={build(null)}
        className={`rounded-full px-3 py-1 border ${
          !active ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200 text-zinc-700"
        }`}
      >
        all
      </Link>
      {CATEGORIES.map((c) => (
        <Link
          key={c}
          href={build(c)}
          className={`rounded-full px-3 py-1 border ${
            active === c ? "bg-zinc-900 text-white border-zinc-900" : "bg-white border-zinc-200 text-zinc-700"
          }`}
        >
          {c}
        </Link>
      ))}
    </div>
  );
}
