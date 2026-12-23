"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard,
  MapPin,
  Clock,
  Route,
  Briefcase,
  Bell,
  Settings,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logout } from "@/store/slices/authSlice";
import { clearLiveState } from "@/store/slices/appDataSlice";
import { useGetNotificationsQuery, useLogoutApiMutation } from "@/store/api/baseApi";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Avatar } from "@/components/ui/avatar";

function buildNavItems(basePath, role) {
  const common = [
    { key: "overview", label: "Overview", href: basePath, icon: LayoutDashboard },
    { key: "live_tracking", label: "Live GPS Map", href: `${basePath}/live-tracking`, icon: MapPin },
    { key: "attendance", label: "Attendance", href: `${basePath}/attendance`, icon: Clock },
    { key: "location_history", label: "Location History", href: `${basePath}/location-history`, icon: Route },
    { key: "field_visits", label: "Field Visits", href: `${basePath}/field-visits`, icon: Briefcase },
    { key: "notifications", label: "Notifications", href: `${basePath}/notifications`, icon: Bell },
  ];

  if (role === "admin") {
    common.push({ key: "settings", label: "Settings", href: `${basePath}/settings`, icon: Settings });
  }
  return common;
}

export function DashboardShell({ role = "admin", children }) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const user = useSelector((state) => state.auth.user);
  const liveNotifications = useSelector((state) => state.appData.liveNotifications);
  const { socketConnected } = useSelector((state) => state.tracking);
  const { data: notificationsRes } = useGetNotificationsQuery(undefined, {
    pollingInterval: socketConnected ? 0 : 6000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const [logoutApi] = useLogoutApiMutation();

  const apiNotifications = Array.isArray(notificationsRes?.data)
    ? notificationsRes.data
    : Array.isArray(notificationsRes)
    ? notificationsRes
    : [];

  const unreadCount = [...liveNotifications, ...apiNotifications].filter((n) => !n.read).length;

  const basePath = role === "manager" ? "/manager" : "/admin";
  const navItems = buildNavItems(basePath, role);

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // proceed with client logout
    }
    dispatch(clearLiveState());
    dispatch(logout());
    router.push("/login");
  };

  const renderSidebarLinks = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
      {navItems.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === basePath
            ? pathname === basePath
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={() => isMobile && setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3.5 rounded-md px-3.5 py-3 text-[15px] font-medium transition-all",
              active
                ? "bg-white/15 text-white border-l-4 border-[#8CE65C] shadow-xs"
                : "text-white/75 hover:bg-white/10 hover:text-white",
              collapsed && !isMobile && "justify-center px-2 border-l-0"
            )}
            title={collapsed && !isMobile ? item.label : undefined}
          >
            <Icon className="h-5 w-5 shrink-0" />
            {(!collapsed || isMobile) && (
              <span className="truncate flex-1">{item.label}</span>
            )}
            {(!collapsed || isMobile) && item.key === "notifications" && unreadCount > 0 && (
              <span className="rounded-md px-2 py-0.5 text-xs font-bold bg-[#8CE65C] text-[#133928]">
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen ft-app-bg">
      {/* FIXED Desktop Gradient Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col ft-sidebar-gradient text-white fixed inset-y-0 left-0 z-30 transition-all duration-200",
          collapsed ? "w-20" : "w-72"
        )}
      >
        <div className="flex items-center justify-between px-4 h-[72px] border-b border-white/12">
          <Link href={basePath} className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-md bg-white/95 flex items-center justify-center shadow-xs shrink-0">
              <BrandLogo size={30} cutoutColor="#FFFFFF" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="font-heading text-lg font-bold tracking-tight text-white leading-tight truncate">
                  FieldTrack
                </p>
                <p className="text-xs text-[#A9DFBA] truncate">
                  {role === "manager" ? "Manager Console" : "Admin Console"}
                </p>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="h-8 w-8 rounded-md hover:bg-white/12 text-white/80 hover:text-white flex items-center justify-center cursor-pointer"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="h-4.5 w-4.5" /> : <ChevronLeft className="h-4.5 w-4.5" />}
          </button>
        </div>

        {renderSidebarLinks(false)}

        <div className="p-3.5 border-t border-white/12">
          <button
            type="button"
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-3 rounded-md px-3.5 py-2.5 text-[15px] font-medium text-white/80 hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer",
              collapsed && "justify-center"
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] ft-sidebar-gradient text-white h-full flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 h-[72px] border-b border-white/12">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-md bg-white flex items-center justify-center">
                  <BrandLogo size={28} cutoutColor="#FFFFFF" />
                </div>
                <div>
                  <p className="font-heading text-base font-bold text-white">FieldTrack</p>
                  <p className="text-xs text-[#A9DFBA]">
                    {role === "manager" ? "Manager Console" : "Admin Console"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-md hover:bg-white/15 text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarLinks(true)}
            <div className="p-3.5 border-t border-white/12">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 rounded-md px-3.5 py-2.5 text-[15px] font-medium text-white/85 hover:bg-red-500/20 cursor-pointer"
              >
                <LogOut className="h-5 w-5" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={cn(
          "min-h-screen flex flex-col transition-all duration-200",
          collapsed ? "lg:pl-20" : "lg:pl-72"
        )}
      >
        <header className="sticky top-0 z-20 h-[72px] bg-white/85 backdrop-blur-md border-b border-[#1B5139]/12 px-5 sm:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-md hover:bg-[#E8F3EA] text-[#1B5139] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="font-heading text-xl font-bold tracking-tight text-[#14221A] truncate">
              {role === "manager" ? "Manager Dashboard" : "Admin Dashboard"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Avatar name={user?.name || "User"} size="md" online />
            <div className="leading-snug text-left">
              <p className="text-[15px] font-semibold text-[#14221A]">{user?.name || ""}</p>
              <p className="text-sm text-[#52675C]">{user?.email || ""}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-7 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
