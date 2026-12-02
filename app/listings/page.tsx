import Link from "next/link";
import { Plus } from "lucide-react";
import { CategoryFilter } from "@/components/category-filter";
import { BrowseList } from "@/components/browse-list";
import { Button } from "@/components/ui/button";

type Props = { searchParams: Promise<{ category?: string }> };

export default async function ListingsPage({ searchParams }: Props) {
  const sp = await searchParams;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Browse tools</h1>
          <p className="text-sm text-stone-500 mt-1">Everything your neighbors are willing to lend.</p>
        </div>
        <Link href="/listings/new" className="shrink-0">
          <Button className="whitespace-nowrap">
            <Plus className="size-4" /> List a tool
          </Button>
        </Link>
      </div>
      <CategoryFilter />
      <BrowseList category={sp.category} />
    </div>
  );
}
