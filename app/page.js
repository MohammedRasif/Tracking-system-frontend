"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { ShieldCheck, Users, Smartphone, ArrowRight } from "lucide-react";
import { switchDemoRole } from "@/store/slices/authSlice";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";
import { Button } from "@/components/ui/button";

export default function WelcomePage() {
  const router = useRouter();
  const dispatch = useDispatch();

  const launchRole = (role, route) => {
    dispatch(switchDemoRole(role));
    router.push(route);
  };

  return (
    <div className="min-h-screen splash-pattern flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
        {/* Left: Reference Mobile Onboarding Card */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[370px] rounded-md bg-gradient-to-b from-[#EDF6EE] via-[#E5F2E7] to-[#D9ECDC] border border-[#1B5139]/18 shadow-lg p-7 flex flex-col items-center text-center min-h-[520px] justify-between">
            <div className="w-full flex items-center justify-between text-sm font-semibold text-[#1B5139]">
              <span>FieldTrack</span>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-white/90 px-2.5 py-1 text-xs text-[#1B5139]">
                <span className="h-2 w-2 rounded-full bg-[#2E8B3D] animate-pulse" />
                GPS Ready
              </span>
            </div>

            <div className="my-6 flex flex-col items-center">
              <BrandLogo size={120} cutoutColor="#E6F2E8" />
              <h1
                className="mt-7 text-3xl sm:text-4xl leading-tight text-[#14221A] font-semibold"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Attendance Made
                <br />
                Effortless
              </h1>
              <p className="mt-3 text-sm text-[#4F6659] max-w-[260px]">
                Track field employees live on map, record attendance, and capture client visits.
              </p>
            </div>

            <Button
              size="lg"
              onClick={() => router.push("/login")}
              className="w-full h-12 text-base"
            >
              Get started
            </Button>
          </div>
        </div>

        {/* Right: Modern Gradient Role Portal Selector */}
        <div className="lg:col-span-7 space-y-5">
          <div className="ft-stat-box rounded-md p-7">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
              Select Your Workspace
            </h2>
            <p className="mt-1.5 text-[15px] text-[#52675C]">
              Role-based access for Admin, Manager, and Employee mobile app.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => launchRole("admin", "/admin")}
                className="group text-left rounded-md border border-[#1B5139]/15 bg-gradient-to-br from-white to-[#EEF7F0] hover:from-[#16432F] hover:to-[#246D43] p-5 transition-all cursor-pointer shadow-xs hover:shadow-md"
              >
                <div className="h-11 w-11 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] group-hover:bg-white/20 text-white flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="mt-3.5 text-base font-bold text-[#14221A] group-hover:text-white">
                  Admin
                </p>
                <p className="mt-1 text-sm text-[#52675C] group-hover:text-white/85">
                  Live map, attendance, history, visits &amp; settings.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5139] group-hover:text-[#9BE86C]">
                  Open <ArrowRight className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchRole("manager", "/manager")}
                className="group text-left rounded-md border border-[#1B5139]/15 bg-gradient-to-br from-white to-[#EEF7F0] hover:from-[#16432F] hover:to-[#246D43] p-5 transition-all cursor-pointer shadow-xs hover:shadow-md"
              >
                <div className="h-11 w-11 rounded-md bg-gradient-to-br from-[#267A37] to-[#42AA47] group-hover:bg-white/20 text-white flex items-center justify-center">
                  <Users className="h-5 w-5" />
                </div>
                <p className="mt-3.5 text-base font-bold text-[#14221A] group-hover:text-white">
                  Manager
                </p>
                <p className="mt-1 text-sm text-[#52675C] group-hover:text-white/85">
                  Monitor Dhaka North team locations &amp; visits.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5139] group-hover:text-[#9BE86C]">
                  Open <ArrowRight className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => launchRole("employee", "/employee")}
                className="group text-left rounded-md border border-[#1B5139]/15 bg-gradient-to-br from-white to-[#EEF7F0] hover:from-[#16432F] hover:to-[#246D43] p-5 transition-all cursor-pointer shadow-xs hover:shadow-md"
              >
                <div className="h-11 w-11 rounded-md bg-gradient-to-br from-[#359640] to-[#5DC24A] group-hover:bg-white/20 text-white flex items-center justify-center">
                  <Smartphone className="h-5 w-5" />
                </div>
                <p className="mt-3.5 text-base font-bold text-[#14221A] group-hover:text-white">
                  Employee
                </p>
                <p className="mt-1 text-sm text-[#52675C] group-hover:text-white/85">
                  Mobile check-in, live GPS &amp; field visits.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5139] group-hover:text-[#9BE86C]">
                  Open <ArrowRight className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>

          <InstallPwaBanner />
        </div>
      </div>
    </div>
  );
}
