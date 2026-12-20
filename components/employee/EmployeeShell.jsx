"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Briefcase, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/employee", label: "Home", icon: Home, exact: true },
  { href: "/employee/updates", label: "Visits", icon: Briefcase, exact: false },
  { href: "/employee/profile", label: "Profile", icon: User, exact: false },
];

export function EmployeeShell({ children }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen ft-app-bg sm:py-5 sm:px-4 flex justify-center">
      <div className="w-full max-w-[460px] min-h-screen sm:min-h-[calc(100vh-2.5rem)] sm:rounded-md bg-gradient-to-b from-[#F6FBF7] via-[#F2F8F3] to-[#EAF4EC] sm:border sm:border-[#1B5139]/15 sm:shadow-lg relative flex flex-col overflow-x-hidden">
        <div className="flex-1 px-5 pt-6 pb-28">{children}</div>

        {/* Bottom Navigation Bar */}
        <div className="fixed sm:sticky bottom-3 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
          <nav
            aria-label="Employee mobile navigation"
            className="pointer-events-auto w-full max-w-[424px] grid grid-cols-3 gap-1.5 rounded-md bg-white/95 backdrop-blur-md p-1.5 shadow-lg border border-[#1B5139]/15"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-2.5 rounded-md text-xs sm:text-sm font-semibold transition-all",
                    active
                      ? "ft-btn-gradient text-white"
                      : "text-[#425B4D] hover:bg-[#EAF5EC] hover:text-[#1B5139]"
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.2 : 1.9} />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
