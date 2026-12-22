"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { ROLE_META } from "@/lib/rbac";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function RoleGuard({ allowedRoles = [], children }) {
  const router = useRouter();
  const { user, isAuthenticated, hydrated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace("/login");
    }
  }, [hydrated, isAuthenticated, router]);

  if (!hydrated || !isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7F4] p-6">
        <BrandLogo size={52} cutoutColor="#F4F7F4" />
        <p className="mt-3 text-sm text-[#5E7066]">Checking access...</p>
      </div>
    );
  }

  const normalizedRole = String(user.role || "").trim().toLowerCase();

  if (allowedRoles.length > 0 && !allowedRoles.includes(normalizedRole)) {
    const userHome = ROLE_META[normalizedRole]?.homeRoute || "/login";

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7F4] p-6">
        <div className="max-w-md w-full rounded-md bg-white border border-[#1B5139]/12 shadow-xs p-7 text-center">
          <div className="mx-auto h-12 w-12 rounded-md bg-amber-50 text-amber-700 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#16231C]">Access Restricted</h2>
          <p className="mt-2 text-sm text-[#5E7066]">
            You are signed in as{" "}
            <strong className="text-[#16231C]">{ROLE_META[normalizedRole]?.label}</strong>. This page
            requires{" "}
            <strong className="text-[#1B5139]">
              {allowedRoles.map((r) => ROLE_META[r]?.label).join(" or ")}
            </strong>{" "}
            access.
          </p>

          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={() => router.push(userHome)} className="w-full">
              Go to My {ROLE_META[normalizedRole]?.label} Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" onClick={() => router.push("/login")} className="w-full">
              Sign in with Another Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
