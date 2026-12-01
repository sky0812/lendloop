"use client";

import { useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

export function EnsureUser() {
  const { isAuthenticated } = useConvexAuth();
  const { isSignedIn } = useAuth();
  const ensure = useMutation(api.users.ensure);
  useEffect(() => {
    if (isAuthenticated && isSignedIn) {
      ensure({}).catch((e) => console.error("users.ensure failed", e));
    }
  }, [isAuthenticated, isSignedIn, ensure]);
  return null;
}
