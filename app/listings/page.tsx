import Link from "next/link";
import { CategoryFilter } from "@/components/category-filter";
import { BrowseList } from "@/components/browse-list";

type Props = { searchParams: Promise<{ category?: string }> };

export default async function ListingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Browse tools</h1>
        <Link
          href="/listings/new"
          className="rounded-md bg-zinc-900 text-white px-3 py-1.5 text-sm hover:bg-zinc-700"
        >
          List a tool
        </Link>
      </div>
      <CategoryFilter />
      <BrowseList category={sp.category} />
    </div>
  );
}
