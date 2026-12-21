"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Briefcase, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveSessionBootstrap } from "@/hooks/useGeoTracking";

const TABS = [
  { href: "/employee", label: "Home", icon: Home, exact: true },
  { href: "/employee/updates", label: "Visits", icon: Briefcase, exact: false },
  { href: "/employee/profile", label: "Profile", icon: User, exact: false },
];

export function EmployeeShell({ children }) {
  const pathname = usePathname();
  useActiveSessionBootstrap();

  return (
    <div className="min-h-screen ft-app-bg sm:py-5 sm:px-4 flex justify-center">
      <div className="w-full max-w-[460px] min-h-screen sm:min-h-[calc(100vh-2.5rem)] sm:rounded-md bg-gradient-to-b from-[#F6FBF7] via-[#F0F8F2] to-[#E6F4E9] sm:border sm:border-[#1B5139]/15 sm:shadow-xl relative flex flex-col overflow-hidden">
        {/* Ambient Floating Soft Emerald Orbs */}
        <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#45B248]/14 blur-3xl animate-orb-1" />
        <div className="pointer-events-none absolute bottom-24 -left-24 h-60 w-60 rounded-full bg-[#1B5139]/10 blur-3xl animate-orb-2" />

        <div className="relative z-10 flex-1 px-5 pt-6 pb-28">{children}</div>

        {/* Compact Floating Full-Rounded Mobile App Bottom Tab Bar */}
        <div className="fixed sm:sticky bottom-4 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
          <nav
            aria-label="Employee mobile navigation"
            className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur-lg p-1.5 shadow-[0_16px_38px_-6px_rgba(27,81,57,0.32)] border border-[#1B5139]/15"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-label={tab.label}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-full font-heading transition-all duration-300 active:scale-95",
                    active
                      ? "ft-btn-gradient ft-shimmer-layer text-white px-5 py-2.5 text-sm font-bold shadow-sm"
                      : "h-11 w-11 text-[#3D5749] hover:bg-[#EBF5ED] hover:text-[#1B5139]"
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.4 : 2.1} />
                  {active && <span className="tracking-tight">{tab.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
