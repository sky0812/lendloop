"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import { useConvexAuth, useQuery } from "convex/react";
import { Hammer, Inbox, ListChecks, LayoutGrid, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { api } from "@/convex/_generated/api";

type NavItem = { href: string; label: string; icon: React.ReactNode; authOnly?: boolean; adminOnly?: boolean };

const items: NavItem[] = [
  { href: "/listings", label: "Browse", icon: <LayoutGrid className="size-4" /> },
  { href: "/my/listings", label: "My listings", icon: <Hammer className="size-4" />, authOnly: true },
  { href: "/my/requests", label: "My requests", icon: <ListChecks className="size-4" />, authOnly: true },
  { href: "/my/incoming", label: "Incoming", icon: <Inbox className="size-4" />, authOnly: true },
  { href: "/admin", label: "Admin", icon: <ShieldCheck className="size-4" />, authOnly: true, adminOnly: true },
];

export function SiteHeader() {
  const { isSignedIn, isLoaded } = useAuth();
  const pathname = usePathname();
  const { isAuthenticated } = useConvexAuth();
  const me = useQuery(api.users.me, isAuthenticated ? {} : "skip");
  const visible = items.filter(
    (i) => (!i.authOnly || isSignedIn) && (!i.adminOnly || me?.role === "admin"),
  );
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/80 backdrop-blur">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={22} />
          <span className="font-semibold tracking-tight">LendLoop</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 text-sm">
          {visible.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100",
                  active && "text-stone-900 bg-stone-100",
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {isLoaded && !isSignedIn ? (
            <Link href="/sign-in">
              <Button size="sm">Sign in</Button>
            </Link>
          ) : null}
          {isSignedIn ? <UserButton /> : null}
        </div>
      </div>
      {isSignedIn ? (
        <nav className="md:hidden border-t border-stone-200 bg-white px-2 py-2 flex gap-1 overflow-x-auto text-xs">
          {visible.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-stone-600 whitespace-nowrap",
                  active && "text-stone-900 bg-stone-100",
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
      ) : null}
    </header>
  );
}
