"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";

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
  const chip = (isActive: boolean) =>
    cn(
      "rounded-full border px-3 py-1 text-xs transition",
      isActive
        ? "bg-stone-900 border-stone-900 text-white"
        : "bg-white border-stone-200 text-stone-700 hover:border-stone-300",
    );
  return (
    <div className="flex flex-wrap gap-2">
      <Link href={build(null)} className={chip(!active)}>
        all
      </Link>
      {CATEGORIES.map((c) => (
        <Link key={c} href={build(c)} className={chip(active === c)}>
          {c}
        </Link>
      ))}
    </div>
  );
}
