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
  Navigation,
  ShieldCheck,
  Sparkles,
  LogOut,
  Loader2,
  Settings2,
} from "lucide-react";
import { useGeoTracking } from "@/hooks/useGeoTracking";
import { isNativeCapacitorPlatform } from "@/services/platformAuth";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { InstallPwaBanner } from "@/components/pwa/InstallPwaBanner";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";
import { formatDurationHours, formatRelativeTime, formatTime } from "@/lib/utils";

export default function EmployeeHomePage() {
  const user = useSelector((state) => state.auth.user);
  const {
    tracking,
    isCheckingOut,
    checkInAndStartTracking,
    checkOutAndStopTracking,
    manualSyncOfflineQueue,
    openLocationSettings,
  } = useGeoTracking();

  const [now, setNow] = useState(null);
  const [confirmCheckOutOpen, setConfirmCheckOutOpen] = useState(false);

  useEffect(() => {
    const initialTick = setTimeout(() => setNow(new Date()), 0);
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => {
      clearTimeout(initialTick);
      clearInterval(timer);
    };
  }, []);

  const firstName = (user?.name || "Employee").split(" ")[0];
  const timeDisplay = now
    ? now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : "--:--";

  const dateDisplay = now
    ? `${now.toLocaleDateString("en-US", { month: "short" })} -${String(now.getDate()).padStart(
        2,
        "0"
      )} ${now.getFullYear()} - ${now.toLocaleDateString("en-US", { weekday: "long" })}`
    : "";

  // STRICT: Tapping Check-Out NEVER triggers POST /attendance/check-out directly.
  // It ALWAYS opens the Confirmation Modal first so check-out cannot happen accidentally.
  const handleMainAttendanceTap = () => {
    if (tracking.isOnDuty) {
      setConfirmCheckOutOpen(true);
    } else {
      checkInAndStartTracking();
    }
  };

  const handleConfirmedCheckOut = async () => {
    const success = await checkOutAndStopTracking({ confirmed: true });
    if (success) {
      setConfirmCheckOutOpen(false);
    }
  };

  return (
    <div className="relative space-y-6">
      {/* Greeting Header */}
      <div className="animate-enter-1 flex items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 border border-[#1B5139]/12 px-2.5 py-0.5 text-xs font-bold text-[#1B5139] shadow-xs mb-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#2E8B3D]" />
            {tracking.isOnDuty ? "On Duty · Tracking Active" : "Ready for Duty"}
          </span>
          <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#14221A]">
            Hey {firstName}
          </h1>
          <p className="text-[15px] font-semibold text-[#476053] mt-0.5">
            {tracking.isOnDuty
              ? "GPS tracking stays active until you confirm Check-Out"
              : "Good Morning! Mark your attendance"}
          </p>
        </div>
        <Link
          href="/employee/profile"
          className="transition-transform hover:scale-105 active:scale-95"
        >
          <Avatar name={user?.name || "Employee"} size="lg" online={tracking.isOnDuty} />
        </Link>
      </div>

      <div className="animate-enter-1">
        <InstallPwaBanner compact />
      </div>

      {/* Bold Digital Clock */}
      <div className="animate-enter-2 text-center pt-2">
        <p className="font-heading text-[48px] font-extrabold tracking-tight text-[#14221A] leading-none tabular-nums drop-shadow-[0_2px_10px_rgba(27,81,57,0.08)]">
          {timeDisplay}
        </p>
        <p className="mt-2 text-[15px] font-semibold text-[#4A6356]">{dateDisplay}</p>
      </div>

      {/* Animated Concentric Ripple Check-In / Check-Out Button */}
      <div className="animate-enter-3 flex flex-col items-center justify-center py-3">
        <button
          type="button"
          onClick={handleMainAttendanceTap}
          disabled={tracking.trackingStatus === "requesting" || isCheckingOut}
          className="group relative flex items-center justify-center focus:outline-none cursor-pointer active:scale-[0.96] transition-transform duration-200"
          aria-label={tracking.isOnDuty ? "Open check out confirmation" : "Check in and start GPS"}
        >
          <span
            className={`pointer-events-none absolute h-[244px] w-[244px] rounded-full border-2 animate-ripple-sonar-1 ${
              tracking.isOnDuty ? "border-[#2E8B3D]/45" : "border-[#1B5139]/22"
            }`}
          />
          <span
            className={`pointer-events-none absolute h-[244px] w-[244px] rounded-full border animate-ripple-sonar-2 ${
              tracking.isOnDuty ? "border-[#45B248]/40" : "border-[#2E8B3D]/20"
            }`}
          />

          <div
            className={`relative z-10 h-[246px] w-[246px] flex items-center justify-center transition-all duration-300 ${
              tracking.isOnDuty ? "ripple-ring-active animate-duty-breath" : "ripple-ring"
            }`}
          >
            <div
              className={`h-[206px] w-[206px] flex items-center justify-center transition-all duration-300 ${
                tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
              }`}
            >
              <div
                className={`h-[168px] w-[168px] flex items-center justify-center transition-all duration-300 ${
                  tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
                }`}
              >
                <div
                  className={`h-[132px] w-[132px] flex items-center justify-center transition-all duration-300 ${
                    tracking.isOnDuty ? "ripple-ring-active" : "ripple-ring"
                  }`}
                >
                  <div
                    className={`h-[98px] w-[98px] rounded-full flex flex-col items-center justify-center gap-1 shadow-lg transition-all duration-300 group-hover:scale-105 ${
                      tracking.isOnDuty
                        ? "ft-btn-gradient ft-shimmer-layer text-white ring-4 ring-[#45B248]/25"
                        : "bg-gradient-to-b from-white to-[#F2F9F4] text-[#14221A] ring-4 ring-[#1B5139]/8"
                    }`}
                  >
                    {tracking.isOnDuty ? (
                      <>
                        <Radio className="h-6 w-6 text-[#8CE65C] animate-pulse" />
                        <span className="font-heading text-sm font-bold">Check out</span>
                      </>
                    ) : tracking.trackingStatus === "requesting" ? (
                      <>
                        <Navigation className="h-5 w-5 text-[#1B5139] animate-spin" />
                        <span className="font-heading text-xs font-bold text-[#1B5139]">
                          Locating...
                        </span>
                      </>
                    ) : (
                      <>
                        <Hand className="h-6 w-6 text-[#D98254] animate-hand-nudge" />
                        <span className="font-heading text-sm font-bold text-[#14221A]">
                          Check in
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Live GPS Status + Interactive Map while On Duty */}
        {tracking.isOnDuty && (
          <div className="mt-5 w-full ft-stat-box rounded-md p-4 space-y-2.5 animate-enter-1">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="success">
                <Radio className="h-3.5 w-3.5 animate-pulse" />
                {tracking.isOnline
                  ? tracking.trackerMode === "capacitor_background"
                    ? "Background GPS Active"
                    : "Live GPS Active"
                  : "Offline Queueing"}
              </Badge>
              <span className="font-heading text-sm font-bold text-[#1B5139]">
                {tracking.currentPosition ? `±${tracking.currentPosition.accuracy}m` : "Locking..."}
              </span>
            </div>

            {tracking.currentPosition && (
              <>
                <div className="flex items-center justify-between text-sm font-semibold text-[#476053]">
                  <span>
                    {tracking.currentPosition.lat.toFixed(5)},{" "}
                    {tracking.currentPosition.lng.toFixed(5)}
                  </span>
                  <span>{formatRelativeTime(tracking.lastSyncedAt)}</span>
                </div>

                <div className="pt-1">
                  <LiveMapCanvas
                    userLocation={tracking.currentPosition}
                    userTrail={tracking.routeTrail}
                    heightClass="h-[195px]"
                    compact
                  />
                </div>
              </>
            )}

            {(!tracking.isOnline || tracking.queuedOfflineCount > 0) && (
              <div className="flex items-center justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800">
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="h-4 w-4" />
                  {tracking.queuedOfflineCount} queued offline
                </span>
                <button
                  type="button"
                  onClick={manualSyncOfflineQueue}
                  className="inline-flex items-center gap-1 font-bold underline cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync
                </button>
              </div>
            )}

            <p className="text-xs font-semibold text-[#4F665A] flex items-center gap-1.5 pt-2 border-t border-[#1B5139]/10">
              <ShieldCheck className="h-4 w-4 text-[#2E8B3D] shrink-0" />
              {tracking.trackerMode === "capacitor_background"
                ? `FieldTrack On Duty — Android background service pinging every ${tracking.intervalSeconds}s until manual Check-Out.`
                : `Live GPS pinging every ${tracking.intervalSeconds}s. Your session stays On Duty until manual Check-Out.`}
            </p>
          </div>
        )}

        {tracking.gpsError && (
          <div className="mt-5 w-full rounded-md bg-amber-50 border border-amber-200 p-4 space-y-3 animate-enter-1">
            <div className="flex items-start gap-2 text-sm font-semibold text-amber-900">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <p>{tracking.gpsError}</p>
            </div>
            <div className="flex flex-col gap-2">
              <Button size="sm" onClick={checkInAndStartTracking} className="w-full">
                Retry GPS Check-in
              </Button>
              {tracking.permissionState === "denied" && isNativeCapacitorPlatform() && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={openLocationSettings}
                  className="w-full"
                >
                  <Settings2 className="h-4 w-4" />
                  Open Android Location Settings
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3 Bold Attendance Stat Boxes */}
      <div className="animate-enter-4 grid grid-cols-3 gap-3 text-center pt-1">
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
            className="ft-stat-box rounded-md p-4 flex flex-col items-center gap-1.5"
          >
            <div className="h-10 w-10 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shadow-sm">
              <Clock3 className="h-5 w-5" />
            </div>
            <p className="font-heading text-base font-extrabold text-[#14221A] mt-0.5">
              {stat.value}
            </p>
            <p className="text-xs font-bold text-[#4B6356]">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Mandatory Manual Check-Out Confirmation Modal (Prevents Accidental Check-Out) */}
      <Dialog
        open={confirmCheckOutOpen}
        onClose={() => !isCheckingOut && setConfirmCheckOutOpen(false)}
        title="Confirm Shift Check-Out?"
        description="Ending your shift will finalize today's attendance and stop background GPS tracking."
      >
        <div className="space-y-4">
          <div className="rounded-md bg-[#EAF5EC] border border-[#1B5139]/15 p-4 grid grid-cols-2 gap-3 text-center">
            <div>
              <p className="text-xs font-bold text-[#4B6356]">Checked In At</p>
              <p className="font-heading text-base font-extrabold text-[#1B5139] mt-0.5">
                {tracking.checkInIso ? formatTime(tracking.checkInIso) : "--:--"}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold text-[#4B6356]">Elapsed Shift</p>
              <p className="font-heading text-base font-extrabold text-[#14221A] mt-0.5">
                {tracking.checkInIso ? formatDurationHours(tracking.checkInIso, null) : "--:--"}
              </p>
            </div>
          </div>

          <p className="text-sm font-medium text-[#476053] leading-relaxed">
            Your location is tracked continuously while you remain <strong>On Duty</strong> — even if
            you minimize or close the app. Only confirm Check-Out when your workday is finished.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              disabled={isCheckingOut}
              onClick={() => setConfirmCheckOutOpen(false)}
              className="w-full font-heading font-bold"
            >
              Stay On Duty
            </Button>
            <Button
              type="button"
              disabled={isCheckingOut}
              onClick={handleConfirmedCheckOut}
              className="w-full font-heading font-bold bg-red-600 hover:bg-red-700 text-white"
            >
              {isCheckingOut ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Checking Out...
                </>
              ) : (
                <>
                  <LogOut className="h-4 w-4" />
                  Yes, Check Out
                </>
              )}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
