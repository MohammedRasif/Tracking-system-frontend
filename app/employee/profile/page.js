"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  Phone,
  Mail,
  MapPin,
  Download,
  Smartphone,
  LogOut,
  Wifi,
  WifiOff,
  RefreshCw,
} from "lucide-react";
import { logout } from "@/store/slices/authSlice";
import { usePwa } from "@/components/pwa/PwaProvider";
import { useGeoTracking } from "@/hooks/useGeoTracking";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function EmployeeProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { isInstalled, promptInstall } = usePwa();
  const { tracking, manualSyncOfflineQueue } = useGeoTracking();

  return (
    <div className="space-y-5">
      <h1 className="animate-enter-1 font-heading text-3xl font-extrabold tracking-tight text-[#14221A]">
        My Profile
      </h1>

      {/* Profile Header Box */}
      <div className="animate-enter-2 ft-stat-box rounded-md p-5 flex items-center gap-4">
        <Avatar name={user?.name || "Rose Akter"} size="xl" online={tracking.isOnDuty} />
        <div className="min-w-0 flex-1">
          <h2 className="font-heading text-xl font-extrabold text-[#14221A] truncate">
            {user?.name || "Rose Akter"}
          </h2>
          <p className="text-sm font-semibold text-[#4B6356] truncate">
            {user?.designation || "Senior Field Executive"}
          </p>
          <div className="mt-2">
            <Badge variant="outline">{user?.employeeId || "EMP-101"}</Badge>
          </div>
        </div>
      </div>

      {/* Contact Details */}
      <div className="animate-enter-3 ft-card rounded-md p-5 space-y-3.5 text-[15px] font-semibold text-[#233A2E]">
        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5 text-[#1B5139]" />
          <span>{user?.email || "rose@fieldtrack.io"}</span>
        </div>
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5 text-[#1B5139]" />
          <span>{user?.phone || "+880 1819-445210"}</span>
        </div>
        <div className="flex items-center gap-3">
          <MapPin className="h-5 w-5 text-[#1B5139]" />
          <span>
            {user?.department || "Field Sales & Inspection"} · {user?.team || "Dhaka North"}
          </span>
        </div>
      </div>

      {/* Install PWA on Phone */}
      <div className="rounded-md bg-gradient-to-br from-[#E2F3E6] to-[#F0F9F2] border border-[#1B5139]/20 p-5 space-y-3.5">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <p className="font-heading text-base font-extrabold text-[#14221A]">
              {isInstalled ? "App Installed on Phone" : "Install FieldTrack App"}
            </p>
            <p className="text-sm font-semibold text-[#476053] mt-0.5">
              {isInstalled
                ? "Running in standalone mode from your home screen."
                : "Add to your phone Home Screen without needing Play Store or App Store."}
            </p>
          </div>
        </div>
        {!isInstalled && (
          <Button onClick={promptInstall} className="w-full font-heading font-bold">
            <Download className="h-4.5 w-4.5" />
            Install App
          </Button>
        )}
      </div>

      {/* GPS & Offline Sync */}
      <div className="ft-card rounded-md p-5 space-y-3.5 text-sm">
        <div className="flex items-center justify-between">
          <span className="font-heading text-base font-extrabold text-[#14221A]">
            GPS &amp; Offline Sync
          </span>
          <Badge variant={tracking.isOnline ? "success" : "warning"}>
            {tracking.isOnline ? (
              <>
                <Wifi className="h-3.5 w-3.5" /> Online
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5" /> Offline
              </>
            )}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-md bg-[#EAF5EC] p-3.5">
          <div>
            <p className="text-xs font-bold text-[#4B6356]">Permission</p>
            <p className="font-heading text-base font-extrabold capitalize text-[#14221A] mt-0.5">
              {tracking.permissionState}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-[#4B6356]">Offline Queue</p>
            <p className="font-heading text-base font-extrabold text-[#14221A] mt-0.5">
              {tracking.queuedOfflineCount} pending
            </p>
          </div>
        </div>

        {tracking.queuedOfflineCount > 0 && (
          <Button variant="secondary" onClick={manualSyncOfflineQueue} className="w-full font-bold">
            <RefreshCw className="h-4 w-4" />
            Sync Queued GPS Points
          </Button>
        )}
      </div>

      <Button
        variant="outline"
        className="w-full font-heading font-bold text-red-700 border-red-200 hover:bg-red-50"
        onClick={() => {
          dispatch(logout());
          router.push("/login");
        }}
      >
        <LogOut className="h-4.5 w-4.5" />
        Sign out
      </Button>
    </div>
  );
}
