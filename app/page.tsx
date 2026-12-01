import { preloadQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { PublicToolList } from "@/components/public-tool-list";
import { LandingCta } from "@/components/landing-cta";
import { Sparkles, Bell, ShieldCheck, Workflow } from "lucide-react";

export default async function Home() {
  const preloaded = await preloadQuery(api.tools.listPublic, {});
  return (
    <div className="flex flex-col gap-16">
      <section className="relative overflow-hidden rounded-3xl border border-stone-200 bg-gradient-to-br from-amber-50 via-white to-stone-50 px-6 sm:px-10 py-14">
        <div className="absolute -top-16 -right-16 size-64 rounded-full bg-amber-100/60 blur-3xl" aria-hidden />
        <div className="absolute -bottom-16 -left-10 size-56 rounded-full bg-stone-200/60 blur-3xl" aria-hidden />
        <div className="relative flex flex-col gap-5 max-w-2xl">
          <span className="inline-flex items-center gap-2 self-start rounded-full border border-amber-200 bg-white/70 px-3 py-1 text-xs text-amber-900">
            <Sparkles className="size-3.5" />
            Neighborhood tool-lending board
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-stone-900 leading-tight">
            Borrow what you need. <span className="text-amber-700">Lend what you don&apos;t.</span>
          </h1>
          <p className="text-lg text-stone-600">
            List the drill that sits in your garage. Borrow the tent you need next weekend. Automated reminders and
            notifications keep everything on track.
          </p>
          <LandingCta />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6">
            <Feature
              icon={<Bell className="size-4" />}
              title="Automated notifications"
              body="Every request pings the right person through n8n."
            />
            <Feature
              icon={<Workflow className="size-4" />}
              title="Overdue reminders"
              body="Daily cron nudges borrowers, idempotent write-back."
            />
            <Feature
              icon={<ShieldCheck className="size-4" />}
              title="Signed webhooks"
              body="HMAC in both directions, secrets never in exports."
            />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Available in the neighborhood</h2>
            <p className="text-sm text-stone-500 mt-1">
              Public preview: tool names and categories only. Sign in to see owners and request a loan.
            </p>
          </div>
        </div>
        <PublicToolList preloaded={preloaded} />
      </section>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white/70 p-4">
      <div className="flex items-center gap-2 text-amber-800">
        {icon}
        <span className="text-sm font-medium">{title}</span>
      </div>
      <p className="text-xs text-stone-500 mt-1">{body}</p>
    </div>
  );
}
