import Link from "next/link";
import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { PublicToolList } from "@/components/public-tool-list";

export default async function Home() {
  const preloaded = await preloadQuery(api.tools.listPublic, {});
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">LendLoop</h1>
        <p className="text-lg text-zinc-600">Borrow what you need. Lend what you don&apos;t.</p>
        <div>
          <Link
            href="/sign-in"
            className="inline-block rounded-md bg-zinc-900 text-white px-4 py-2 text-sm hover:bg-zinc-700"
          >
            Sign in to lend or borrow
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Available in the neighborhood</h2>
        <p className="text-sm text-zinc-500">
          Public view: tool name and category only. Sign in to see details, owners, and request a loan.
        </p>
        <PublicToolList preloaded={preloaded} />
      </section>
    </div>
  );
}
