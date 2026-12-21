"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { ArrowRight } from "lucide-react";
import { ROLE_META } from "@/lib/rbac";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";
import { Button } from "@/components/ui/button";

export default function WelcomePage() {
  const router = useRouter();
  const { hydrated, isAuthenticated, user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (hydrated && isAuthenticated && user?.role) {
      router.replace(ROLE_META[user.role]?.homeRoute || "/login");
    }
  }, [hydrated, isAuthenticated, user, router]);

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[390px] space-y-5 animate-enter-1">
        <div className="rounded-md bg-gradient-to-b from-[#EDF6EE] via-[#E5F2E7] to-[#D9ECDC] border border-[#1B5139]/18 shadow-lg p-7 flex flex-col items-center text-center min-h-[520px] justify-between">
          <div className="w-full flex items-center justify-between text-sm font-semibold text-[#1B5139]">
            <span>FieldTrack</span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/90 px-2.5 py-1 text-xs text-[#1B5139]">
              <span className="h-2 w-2 rounded-full bg-[#2E8B3D] animate-pulse" />
              Live GPS
            </span>
          </div>

          <div className="my-6 flex flex-col items-center">
            <BrandLogo size={124} cutoutColor="#E6F2E8" />
            <h1
              className="mt-7 text-3xl sm:text-4xl leading-tight text-[#14221A] font-semibold"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Attendance Made
              <br />
              Effortless
            </h1>
            <p className="mt-3 text-sm font-medium text-[#4F6659] max-w-[260px]">
              Real-time employee GPS tracking, attendance verification, and field visits.
            </p>
          </div>

          <Button
            size="lg"
            onClick={() => router.push("/login")}
            className="w-full h-12 text-base font-heading"
          >
            Get started
            <ArrowRight className="h-4.5 w-4.5" />
          </Button>
        </div>

        <InstallPwaBanner compact />
      </div>
    </div>
  );
}
