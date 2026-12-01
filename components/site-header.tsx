"use client";

import Link from "next/link";
import { UserButton, useAuth } from "@clerk/nextjs";

export function SiteHeader() {
  const { isSignedIn, isLoaded } = useAuth();
  return (
    <header className="w-full border-b border-zinc-200 bg-white">
      <div className="w-full max-w-5xl mx-auto px-4 h-14 flex items-center gap-6">
        <Link href="/" className="font-semibold">
          LendLoop
        </Link>
        <nav className="flex items-center gap-4 text-sm text-zinc-600">
          <Link href="/listings">Browse</Link>
          {isSignedIn ? (
            <>
              <Link href="/my/listings">My listings</Link>
              <Link href="/my/requests">My requests</Link>
              <Link href="/my/incoming">Incoming</Link>
            </>
          ) : null}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {isLoaded && !isSignedIn ? (
            <Link
              href="/sign-in"
              className="rounded-md bg-zinc-900 text-white px-3 py-1.5 text-sm hover:bg-zinc-700"
            >
              Sign in
            </Link>
          ) : null}
          {isSignedIn ? <UserButton afterSignOutUrl="/" /> : null}
        </div>
      </div>
    </header>
  );
}
