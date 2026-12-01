"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function LandingCta() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) {
    return <Skeleton className="h-10 w-48" />;
  }
  if (isSignedIn) {
    return (
      <div className="flex flex-wrap gap-3">
        <Link href="/listings">
          <Button>
            Browse tools <ArrowRight className="size-4" />
          </Button>
        </Link>
        <Link href="/listings/new">
          <Button variant="secondary">
            <Plus className="size-4" /> List a tool
          </Button>
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/sign-in">
        <Button>
          Sign in to lend or borrow <ArrowRight className="size-4" />
        </Button>
      </Link>
      <Link href="/listings">
        <Button variant="secondary">See what&apos;s available</Button>
      </Link>
    </div>
  );
}
