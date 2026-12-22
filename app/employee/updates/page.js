"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Briefcase,
  Clock,
  MapPin,
  CheckCircle2,
  Loader2,
  Route,
  Calendar,
  Radio,
  Layers,
} from "lucide-react";
import {
  useCompleteFieldVisitMutation,
  useCreateFieldVisitMutation,
  useGetFieldVisitsQuery,
  useGetMyAttendanceQuery,
  useGetMyLocationHistoryQuery,
} from "@/store/api/baseApi";
import { parseRouteHistoryResponse } from "@/lib/routeHistory";
import { useRoutePlayback } from "@/hooks/useRoutePlayback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";
import { RoutePlaybackBar } from "@/components/maps/RoutePlaybackBar";

function getLocalDateIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function EmployeeUpdatesInner() {
  const searchParams = useSearchParams();
  const paramTab = searchParams.get("tab");
  const initialTab =
    paramTab === "attendance" ? "attendance" : paramTab === "route" ? "route" : "visits";
  const todayIso = useMemo(() => getLocalDateIso(0), []);
  const yesterdayIso = useMemo(() => getLocalDateIso(-1), []);

  const [tab, setTab] = useState(initialTab);
  const [routeDate, setRouteDate] = useState(todayIso);
  const [activeStop, setActiveStop] = useState(0);

  const user = useSelector((state) => state.auth.user);
  const tracking = useSelector((state) => state.tracking);

  const { data: visitsRes, isLoading: loadingVisits } = useGetFieldVisitsQuery();
  const { data: attendanceRes, isLoading: loadingAttendance } = useGetMyAttendanceQuery();
  const { data: myHistoryRes, isFetching: loadingRoute } = useGetMyLocationHistoryQuery(routeDate, {
    skip: tab !== "route",
  });
  const [createFieldVisit, { isLoading: isSaving }] = useCreateFieldVisitMutation();
  const [completeFieldVisit] = useCompleteFieldVisitMutation();

  const [visitForm, setVisitForm] = useState({
    clientName: "",
    purpose: "",
    address: "",
    notes: "",
  });

  const myVisits = useMemo(() => {
    const raw = visitsRes?.data || (Array.isArray(visitsRes) ? visitsRes : []);
    return Array.isArray(raw) ? raw : [];
  }, [visitsRes]);

  const myAttendance = useMemo(() => {
    const raw = attendanceRes?.data || (Array.isArray(attendanceRes) ? attendanceRes : []);
    return Array.isArray(raw) ? raw : [];
  }, [attendanceRes]);

  const { points: myRoutePoints, summary: routeSummary } = useMemo(
    () => parseRouteHistoryResponse(myHistoryRes),
    [myHistoryRes]
  );

  const playback = useRoutePlayback(myRoutePoints, setActiveStop);

  const isToday = routeDate === todayIso;
  const stillOnDuty = routeSummary.isStillOnDuty || (isToday && tracking.isOnDuty);

  const handleRouteDateChange = (nextDate) => {
    playback.resetPlayback();
    setRouteDate(nextDate);
    setActiveStop(0);
  };

  const handleSelectStop = (idx) => {
    setActiveStop(idx);
    if (playback.canPlay) {
      playback.seekTo(idx);
    }
  };

  const submitVisit = async (e) => {
    e.preventDefault();
    if (!visitForm.clientName.trim()) return;
    try {
      await createFieldVisit({
        employeeName: user?.name || "",
        team: user?.team || "",
        ...visitForm,
        address:
          visitForm.address.trim() ||
          (tracking.currentPosition
            ? `${tracking.currentPosition.lat.toFixed(5)}, ${tracking.currentPosition.lng.toFixed(5)}`
            : ""),
        coords: tracking.currentPosition
          ? { lat: tracking.currentPosition.lat, lng: tracking.currentPosition.lng }
          : undefined,
      }).unwrap();
      toast.success("Field visit logged");
      setVisitForm({ clientName: "", purpose: "", address: "", notes: "" });
    } catch (err) {
      toast.error(err?.data?.message || "Failed to log field visit");
    }
  };

  const handleCompleteVisit = async (id) => {
    try {
      await completeFieldVisit(id).unwrap();
      toast.success("Visit completed");
    } catch (err) {
      toast.error(err?.data?.message || "Could not complete visit");
    }
  };

  return (
    <div className="space-y-5">
      <div className="animate-enter-1">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#14221A]">
          Visits &amp; History
        </h1>
        <p className="text-[15px] font-semibold text-[#4B6356] mt-0.5">
          Log client visits, replay your GPS route history, or review attendance.
        </p>
      </div>

      {/* Compact Full-Rounded Mobile App Segmented Pill Tabs */}
      <div className="animate-enter-2 flex justify-center">
        <div className="inline-grid grid-cols-3 gap-1 rounded-full bg-white/95 p-1.5 border border-[#1B5139]/15 shadow-sm w-full">
          {[
            { id: "visits", label: "Visits", icon: Briefcase },
            { id: "route", label: "Route", icon: Route },
            { id: "attendance", label: "Attendance", icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`font-heading flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  active ? "ft-btn-gradient text-white shadow-xs" : "text-[#3D5749] hover:bg-[#EFF7F1]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={2.3} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: FIELD VISITS */}
      {tab === "visits" && (
        <div className="space-y-4 animate-enter-3">
          {(myVisits.length > 0 || tracking.currentPosition) && (
            <div className="ft-card rounded-md p-2.5">
              <LiveMapCanvas
                visitMarkers={myVisits}
                userLocation={tracking.currentPosition}
                heightClass="h-[205px]"
                compact
              />
            </div>
          )}

          <form onSubmit={submitVisit} className="ft-stat-box rounded-md p-5 space-y-3.5">
            <h2 className="font-heading text-lg font-extrabold text-[#14221A]">
              Log Client Field Visit
            </h2>
            <div>
              <Label>Client / Site Name</Label>
              <Input
                value={visitForm.clientName}
                onChange={(e) => setVisitForm({ ...visitForm, clientName: e.target.value })}
                placeholder="Enter client or site name"
                className="font-semibold"
                required
              />
            </div>
            <div>
              <Label>Purpose</Label>
              <Input
                value={visitForm.purpose}
                onChange={(e) => setVisitForm({ ...visitForm, purpose: e.target.value })}
                placeholder="Inspection, delivery, or meeting"
                className="font-semibold"
                required
              />
            </div>
            <div>
              <Label>Location (Auto-uses GPS if empty)</Label>
              <Input
                value={visitForm.address}
                onChange={(e) => setVisitForm({ ...visitForm, address: e.target.value })}
                className="font-semibold"
                placeholder={
                  tracking.currentPosition
                    ? `GPS: ${tracking.currentPosition.lat.toFixed(5)}, ${tracking.currentPosition.lng.toFixed(5)}`
                    : "Enter site address"
                }
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={visitForm.notes}
                onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                placeholder="Visit details..."
                className="font-medium"
              />
            </div>
            <Button type="submit" disabled={isSaving} className="w-full font-heading font-bold">
              {isSaving ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <MapPin className="h-4.5 w-4.5" />
              )}
              Save Field Visit
            </Button>
          </form>

          <div className="space-y-3">
            {myVisits.map((v) => {
              const visitId = v.id || v._id;
              return (
                <div key={visitId} className="ft-card rounded-md overflow-hidden">
                  <div
                    className={`h-1 w-full ${
                      v.status === "Completed"
                        ? "bg-gradient-to-r from-[#1B5139] via-[#2E8B3D] to-[#76D632]"
                        : "bg-gradient-to-r from-amber-500 to-orange-400"
                    }`}
                  />
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-heading text-lg font-extrabold text-[#14221A]">
                          {v.clientName}
                        </p>
                        <p className="text-sm font-bold text-[#1B5139]">{v.purpose}</p>
                      </div>
                      <Badge variant={v.status === "Completed" ? "success" : "warning"}>
                        {v.status}
                      </Badge>
                    </div>
                    {v.notes && <p className="text-sm font-medium text-[#476053]">{v.notes}</p>}
                    <div className="flex items-center justify-between pt-2.5 border-t border-[#1B5139]/10 text-sm font-semibold text-[#476053]">
                      <span>In: {v.checkInTime || "--:--"}</span>
                      {v.status !== "Completed" && (
                        <button
                          type="button"
                          onClick={() => handleCompleteVisit(visitId)}
                          className="inline-flex items-center gap-1.5 font-bold text-[#1B5139] cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Complete Visit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {!loadingVisits && myVisits.length === 0 && (
              <div className="ft-card rounded-md p-6 text-center text-sm font-semibold text-[#52675C]">
                No field visits logged yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MY ROUTE HISTORY (GET /locations/history/me?date=YYYY-MM-DD) */}
      {tab === "route" && (
        <div className="space-y-4 animate-enter-3">
          <div className="ft-stat-box rounded-md p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-md bg-white border border-[#1B5139]/15 p-0.5">
                <button
                  type="button"
                  onClick={() => handleRouteDateChange(todayIso)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                    routeDate === todayIso
                      ? "bg-[#1B5139] text-white"
                      : "text-[#3C5648] hover:bg-[#EAF5EC]"
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => handleRouteDateChange(yesterdayIso)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                    routeDate === yesterdayIso
                      ? "bg-[#1B5139] text-white"
                      : "text-[#3C5648] hover:bg-[#EAF5EC]"
                  }`}
                >
                  Yesterday
                </button>
              </div>

              <div className="relative flex items-center">
                <Calendar className="h-4 w-4 text-[#1B5139] absolute left-2.5 pointer-events-none" />
                <Input
                  type="date"
                  value={routeDate}
                  max={todayIso}
                  onChange={(e) => handleRouteDateChange(e.target.value)}
                  className="h-9 pl-8 pr-2.5 text-xs font-bold w-36"
                  aria-label="Select route history date"
                />
              </div>
            </div>

            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md bg-[#EAF5EC] p-2.5">
                <p className="text-[11px] font-bold text-[#4B6356]">Points</p>
                <p className="font-heading text-base font-extrabold text-[#14221A] mt-0.5">
                  {routeSummary.totalPoints}
                </p>
              </div>
              <div className="rounded-md bg-[#EAF5EC] p-2.5">
                <p className="text-[11px] font-bold text-[#4B6356] flex items-center justify-center gap-1">
                  <Layers className="h-3 w-3 text-[#2E8B3D]" /> Bg Pings
                </p>
                <p className="font-heading text-base font-extrabold text-[#1B5139] mt-0.5">
                  {routeSummary.backgroundPoints}
                </p>
              </div>
              <div className="rounded-md bg-[#EAF5EC] p-2.5">
                <p className="text-[11px] font-bold text-[#4B6356]">Distance</p>
                <p className="font-heading text-base font-extrabold text-[#14221A] mt-0.5">
                  {routeSummary.totalDistanceKm} km
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md bg-white border border-[#1B5139]/12 px-3 py-2 text-xs font-bold text-[#2A4235]">
              <span>Check-In: {routeSummary.checkIn}</span>
              <span>→</span>
              {routeSummary.checkOut ? (
                <span>Check-Out: {routeSummary.checkOut}</span>
              ) : stillOnDuty ? (
                <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                  <Radio className="h-3 w-3 animate-pulse" />
                  Still On Duty
                </Badge>
              ) : (
                <span>Check-Out: —</span>
              )}
            </div>
          </div>

          {/* Interactive Route Polyline Map + Playback Controls */}
          <div className="ft-card rounded-md p-2.5 space-y-2.5">
            <LiveMapCanvas
              employees={[]}
              routePoints={myRoutePoints}
              activeStopIndex={activeStop}
              isStillOnDuty={stillOnDuty}
              playbackPosition={playback.playbackPosition}
              traveledPositions={playback.traveledPositions}
              isPlayingRoute={playback.isPlaying}
              heightClass="h-[250px]"
              compact
            />
            <RoutePlaybackBar routePoints={myRoutePoints} playback={playback} compact />
          </div>

          {/* Clickable Chronological Visited Street Address Timeline */}
          <div className="ft-card rounded-md p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-extrabold text-[#14221A]">
                Visited Addresses Timeline
              </h3>
              {loadingRoute && <Loader2 className="h-4 w-4 animate-spin text-[#1B5139]" />}
            </div>

            {myRoutePoints.length > 0 ? (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
                {myRoutePoints.map((pt, idx) => {
                  const tag =
                    idx === 0
                      ? "START"
                      : idx === myRoutePoints.length - 1 && myRoutePoints.length > 1
                      ? stillOnDuty
                        ? "LIVE"
                        : "END"
                      : `#${idx + 1}`;
                  const active = activeStop === idx;
                  return (
                    <button
                      key={`${pt.id}-${idx}`}
                      type="button"
                      onClick={() => handleSelectStop(idx)}
                      className={`w-full text-left px-3 py-2.5 rounded-md text-sm flex items-start gap-2.5 transition-all cursor-pointer ${
                        active
                          ? "ft-btn-gradient text-white shadow-xs"
                          : "bg-[#F5FAF6] border border-[#1B5139]/12 text-[#14221A] hover:bg-[#E7F4EA]"
                      }`}
                    >
                      <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5 flex-wrap">
                          <span className="font-heading font-bold">{pt.time}</span>
                          <div className="flex items-center gap-1">
                            {pt.isBackground && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                  active
                                    ? "bg-white/25 text-white"
                                    : "bg-emerald-100 text-[#17592F]"
                                }`}
                              >
                                Background
                              </span>
                            )}
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                active
                                  ? "bg-white/20 text-white"
                                  : "bg-white text-[#1B5139] border border-[#1B5139]/15"
                              }`}
                            >
                              {tag}
                            </span>
                          </div>
                        </div>
                        <p
                          className={`text-xs mt-1 leading-snug ${
                            active ? "text-white/95" : "text-[#425A4D]"
                          }`}
                        >
                          {pt.label}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              !loadingRoute && (
                <p className="text-sm font-semibold text-[#52675C] text-center py-6">
                  No GPS route points recorded for {routeDate}.
                </p>
              )
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE HISTORY */}
      {tab === "attendance" && (
        <div className="space-y-3 animate-enter-3">
          {myAttendance.map((att) => (
            <div key={att.id || att._id} className="ft-stat-box rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-lg font-extrabold text-[#14221A]">
                  {att.date}
                </span>
                <Badge variant={att.status === "Absent" ? "danger" : "success"}>
                  {att.status}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm text-center rounded-md bg-[#EAF5EC] p-3">
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Check In</p>
                  <p className="font-heading font-extrabold text-[#1B5139] mt-0.5">
                    {att.checkIn || "--:--"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Check Out</p>
                  <p className="font-heading font-extrabold text-[#14221A] mt-0.5">
                    {att.checkOut || "--:--"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Total</p>
                  <p className="font-heading font-extrabold text-[#14221A] mt-0.5">
                    {att.totalHours || "--:--"}
                  </p>
                </div>
              </div>
              {att.location && (
                <p className="text-sm font-semibold text-[#476053] flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#2E8B3D]" /> {att.location}
                </p>
              )}
            </div>
          ))}

          {!loadingAttendance && myAttendance.length === 0 && (
            <div className="ft-card rounded-md p-6 text-center text-sm font-semibold text-[#52675C]">
              No attendance history recorded yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EmployeeUpdatesPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm font-semibold text-[#52675C]">Loading...</div>}>
      <EmployeeUpdatesInner />
    </Suspense>
  );
}
