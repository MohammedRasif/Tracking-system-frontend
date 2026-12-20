"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
import {
  Hand,
  Radio,
  WifiOff,
  RefreshCw,
  AlertCircle,
  Clock3,
  Briefcase,
  History,
  Navigation,
  ShieldCheck,
} from "lucide-react";
import { useGeoTracking } from "@/hooks/useGeoTracking";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";
import { formatDurationHours, formatRelativeTime, formatTime } from "@/lib/utils";

export default function EmployeeHomePage() {
  const user = useSelector((state) => state.auth.user);
  const {
    tracking,
    checkInAndStartTracking,
    checkOutAndStopTracking,
    startDemoSimulatedGps,
    manualSyncOfflineQueue,
  } = useGeoTracking();

  const [now, setNow] = useState(null);

  useEffect(() => {
    const initialTick = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(initialTick);
      clearInterval(timer);
    };
  }, []);

  const firstName = (user?.name || "Rose").split(" ")[0];
  const timeDisplay = now
    ? now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : "09:00 AM";

  const dateDisplay = now
    ? `${now.toLocaleDateString("en-US", { month: "short" })} -${String(now.getDate()).padStart(
        2,
        "0"
      )} ${now.getFullYear()} - ${now.toLocaleDateString("en-US", { weekday: "long" })}`
    : "Today";

  const handleMainAttendanceTap = () => {
    if (tracking.isOnDuty) {
      checkOutAndStopTracking();
    } else {
      checkInAndStartTracking();
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14221A]">Hey {firstName}</h1>
          <p className="text-sm text-[#52675C] mt-0.5">
            {tracking.isOnDuty
              ? "On Duty — Live GPS active"
              : "Good Morning! Mark your attendance"}
          </p>
        </div>
        <Link href="/employee/profile">
          <Avatar name={user?.name || "Rose Akter"} size="lg" online={tracking.isOnDuty} />
        </Link>
      </div>

      <InstallPwaBanner compact />

      {/* Digital Clock */}
      <div className="text-center pt-1">
        <p className="text-[42px] font-bold tracking-tight text-[#14221A] leading-none tabular-nums">
          {timeDisplay}
        </p>
        <p className="mt-2 text-sm font-medium text-[#52675C]">{dateDisplay}</p>
      </div>

      {/* Concentric Ripple Check-In / Check-Out Button */}
      <div className="flex flex-col items-center justify-center py-1">
        <button
          type="button"
          onClick={handleMainAttendanceTap}
          disabled={tracking.trackingStatus === "requesting"}
          className="group relative flex items-center justify-center focus:outline-none cursor-pointer active:scale-[0.98] transition-transform"
          aria-label={tracking.isOnDuty ? "Check out and stop GPS" : "Check in and start GPS"}
        >
          <div
            className={`h-[244px] w-[244px] flex items-center justify-center transition-all ${
              tracking.isOnDuty ? "ripple-ring-active animate-duty-breath" : "ripple-ring"
            }`}
          >
            <div
              className={`h-[204px] w-[204px] flex items-center justify-center ${
                tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
              }`}
            >
              <div
                className={`h-[166px] w-[166px] flex items-center justify-center ${
                  tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
                }`}
              >
                <div
                  className={`h-[130px] w-[130px] flex items-center justify-center ${
                    tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
                  }`}
                >
                  <div
                    className={`h-[98px] w-[98px] rounded-full flex flex-col items-center justify-center gap-1 shadow-md transition-all ${
                      tracking.isOnDuty
                        ? "ft-btn-gradient text-white"
                        : "bg-white text-[#14221A] group-hover:bg-[#F5FBF6]"
                    }`}
                  >
                    {tracking.isOnDuty ? (
                      <>
                        <Radio className="h-6 w-6 text-[#8CE65C] animate-pulse" />
                        <span className="text-sm font-semibold">Check out</span>
                      </>
                    ) : tracking.trackingStatus === "requesting" ? (
                      <>
                        <Navigation className="h-5 w-5 text-[#1B5139] animate-spin" />
                        <span className="text-xs font-semibold text-[#1B5139]">Locating...</span>
                      </>
                    ) : (
                      <>
                        <Hand className="h-6 w-6 text-[#D98254]" />
                        <span className="text-sm font-semibold text-[#14221A]">Check in</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Live GPS Status */}
        {tracking.isOnDuty && tracking.currentPosition && (
          <div className="mt-4 w-full ft-card rounded-md p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="success">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                {tracking.trackingStatus === "simulated"
                  ? "Demo GPS Active"
                  : tracking.isOnline
                  ? "Live GPS Active"
                  : "Offline Queueing"}
              </Badge>
              <span className="text-sm font-bold text-[#1B5139]">
                ±{tracking.currentPosition.accuracy}m
              </span>
            </div>

            <div className="flex items-center justify-between text-sm text-[#52675C]">
              <span>
                {tracking.currentPosition.lat.toFixed(5)}, {tracking.currentPosition.lng.toFixed(5)}
              </span>
              <span>{formatRelativeTime(tracking.lastSyncedAt)}</span>
            </div>

            {(!tracking.isOnline || tracking.queuedOfflineCount > 0) && (
              <div className="flex items-center justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-4 w-4" />
                  {tracking.queuedOfflineCount} queued offline
                </span>
                <button
                  type="button"
                  onClick={manualSyncOfflineQueue}
                  className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync
                </button>
              </div>
            )}

            <p className="text-xs text-[#52675C] flex items-center gap-1.5 pt-2 border-t border-[#1B5139]/10">
              <ShieldCheck className="h-4 w-4 text-[#2E8B3D] shrink-0" />
              Keep app active while on duty for continuous GPS updates.
            </p>
          </div>
        )}

        {tracking.gpsError && (
          <div className="mt-4 w-full rounded-md bg-amber-50 border border-amber-200 p-4 space-y-3">
            <div className="flex items-start gap-2 text-sm text-amber-900">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <p>{tracking.gpsError}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={checkInAndStartTracking} className="flex-1">
                Retry Real GPS
              </Button>
              <Button size="sm" variant="secondary" onClick={startDemoSimulatedGps} className="flex-1">
                Use Demo GPS
              </Button>
            </div>
          </div>
        )}

        {!tracking.isOnDuty && !tracking.gpsError && (
          <button
            type="button"
            onClick={startDemoSimulatedGps}
            className="mt-3 text-sm font-medium text-[#1B5139] hover:underline cursor-pointer"
          >
            Testing without GPS? Start Demo Check-in
          </button>
        )}
      </div>

      {/* 3 Attendance Stat Cards */}
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          {
            label: "Check in",
            value: tracking.checkInIso ? formatTime(tracking.checkInIso) : "--:--",
          },
          {
            label: "Check out",
            value: tracking.checkOutIso ? formatTime(tracking.checkOutIso) : "--:--",
          },
          {
            label: "Total Hrs",
            value: tracking.checkInIso
              ? formatDurationHours(tracking.checkInIso, tracking.checkOutIso)
              : "--:--",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="ft-card rounded-md p-3.5 flex flex-col items-center gap-1.5"
          >
            <div className="h-9 w-9 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center">
              <Clock3 className="h-4.5 w-4.5" />
            </div>
            <p className="text-[15px] font-bold text-[#14221A]">{stat.value}</p>
            <p className="text-xs text-[#52675C]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions (Field Visits & Attendance History) */}
      <div>
        <p className="text-sm font-semibold text-[#476053] mb-2.5">Quick Actions</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Log Field Visit", href: "/employee/updates?tab=visits", icon: Briefcase },
            { label: "Attendance History", href: "/employee/updates?tab=attendance", icon: History },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.label}
                href={act.href}
                className="ft-card rounded-md p-4 flex items-center gap-3 hover:border-[#1B5139]/35 transition-all"
              >
                <span className="h-10 w-10 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-sm font-semibold text-[#14221A]">{act.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
