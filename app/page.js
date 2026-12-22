"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { ROLE_META } from "@/lib/rbac";

/**
 * Root Entry Point:
 * Behind the 3-second animated splash screen, redirects immediately:
 * - If authenticated -> straight to the user's backend-assigned role route (/admin, /manager, or /employee)
 * - If not authenticated -> straight to the universal /login page (no welcome step, no role picker)
 */
export default function RootRedirectPage() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!hydrated) return;

    const normalizedRole = String(user?.role || "").trim().toLowerCase();
    const targetRoute =
      isAuthenticated && ROLE_META[normalizedRole]?.homeRoute
        ? ROLE_META[normalizedRole].homeRoute
        : "/login";

    router.replace(targetRoute);
  }, [hydrated, isAuthenticated, user, router]);

  return <div className="min-h-screen splash-pattern" />;
}
