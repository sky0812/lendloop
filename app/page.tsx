import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { PublicToolList } from "@/components/public-tool-list";
import { LandingCta } from "@/components/landing-cta";

export default async function Home() {
  const preloaded = await preloadQuery(api.tools.listPublic, {});
  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">LendLoop</h1>
        <p className="text-lg text-zinc-600">Borrow what you need. Lend what you don&apos;t.</p>
        <LandingCta />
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
