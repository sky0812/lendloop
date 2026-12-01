import Link from "next/link";
import { Plus } from "lucide-react";
import { MyListings } from "@/components/my-listings";
import { Button } from "@/components/ui/button";

export default function Page() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My listings</h1>
          <p className="text-sm text-stone-500 mt-1">Tools you are willing to lend.</p>
        </div>
        <Link href="/listings/new">
          <Button>
            <Plus className="size-4" /> New listing
          </Button>
        </Link>
      </div>
      <MyListings />
    </div>
  );
}
