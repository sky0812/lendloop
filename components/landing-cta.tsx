"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";

export function LandingCta() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) {
    return <div className="h-10" aria-hidden />;
  }
  if (isSignedIn) {
    return (
      <div className="flex gap-3">
        <Link
          href="/listings"
          className="inline-block rounded-md bg-zinc-900 text-white px-4 py-2 text-sm hover:bg-zinc-700"
        >
          Browse tools
        </Link>
        <Link
          href="/listings/new"
          className="inline-block rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm hover:bg-zinc-100"
        >
          List a tool
        </Link>
      </div>
    );
  }
  return (
    <Link
      href="/sign-in"
      className="inline-block rounded-md bg-zinc-900 text-white px-4 py-2 text-sm hover:bg-zinc-700"
    >
      Sign in to lend or borrow
    </Link>
  );
}
