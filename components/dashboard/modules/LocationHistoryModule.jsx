"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Calendar, MapPin, Search, Route, Radio, Clock, Layers } from "lucide-react";
import { setLiveEmployees } from "@/store/slices/appDataSlice";
import {
  useGetAttendanceQuery,
  useGetLiveLocationsQuery,
  useGetLocationHistoryQuery,
} from "@/store/api/baseApi";
import { parseRouteHistoryResponse } from "@/lib/routeHistory";
import { useRoutePlayback } from "@/hooks/useRoutePlayback";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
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

export function LocationHistoryModule() {
  const dispatch = useDispatch();
  const { employees } = useSelector((state) => state.appData);
  const { data: liveResponse } = useGetLiveLocationsQuery();
  const { data: attendanceResponse } = useGetAttendanceQuery();

  useEffect(() => {
    const incoming =
      liveResponse?.data?.employees ||
      liveResponse?.data?.locations ||
      liveResponse?.employees ||
      liveResponse?.locations ||
      (Array.isArray(liveResponse?.data) ? liveResponse.data : null) ||
      (Array.isArray(liveResponse) ? liveResponse : null);
    if (incoming) {
      dispatch(setLiveEmployees(incoming));
    }
  }, [liveResponse, dispatch]);

  const todayIso = useMemo(() => getLocalDateIso(0), []);
  const yesterdayIso = useMemo(() => getLocalDateIso(-1), []);

  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(todayIso);

  // Merge employees from Live Locations + Attendance so employees who worked yesterday
  // are selectable even if they haven't checked in today yet.
  const allSelectableEmployees = useMemo(() => {
    const byId = new Map();
    employees.forEach((emp) => {
      if (emp.id) byId.set(String(emp.id), emp);
    });

    const attList =
      attendanceResponse?.data || (Array.isArray(attendanceResponse) ? attendanceResponse : []);
    if (Array.isArray(attList)) {
      attList.forEach((row) => {
        const empId = row.employeeId || row.userId || row.employee?._id || row.employee?.id;
        if (!empId) return;
        const key = String(empId);
        if (!byId.has(key)) {
          byId.set(key, {
            id: key,
            code: row.employeeCode || row.code || "",
            name: row.employeeName || row.employee?.name || "Employee",
            designation: row.designation || row.team || "",
            status: row.status === "On Duty" ? "on_duty" : "active",
          });
        }
      });
    }

    return Array.from(byId.values());
  }, [employees, attendanceResponse]);

  const availableEmployees = useMemo(() => {
    return allSelectableEmployees.filter((emp) => {
      if (search.trim()) {
        return (emp.name || "").toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
  }, [allSelectableEmployees, search]);

  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [activeStop, setActiveStop] = useState(0);

  const activeId = availableEmployees.some((e) => e.id === selectedEmpId)
    ? selectedEmpId
    : availableEmployees[0]?.id || null;

  const { data: historyResponse, isFetching: loadingHistory } = useGetLocationHistoryQuery(
    { employeeId: activeId, date: selectedDate },
    { skip: !activeId }
  );

  const { points: routePoints, summary } = useMemo(
    () => parseRouteHistoryResponse(historyResponse),
    [historyResponse]
  );

  const playback = useRoutePlayback(routePoints, setActiveStop);

  const selectedEmp = allSelectableEmployees.find((e) => e.id === activeId);
  const isTodaySelected = selectedDate === todayIso;
  const stillOnDuty =
    summary.isStillOnDuty || (isTodaySelected && selectedEmp?.status === "on_duty");

  const handleDateChange = (nextDate) => {
    playback.resetPlayback();
    setSelectedDate(nextDate);
    setActiveStop(0);
  };

  const handleSelectEmployee = (empId) => {
    playback.resetPlayback();
    setSelectedEmpId(empId);
    setActiveStop(0);
  };

  const handleSelectStop = (idx) => {
    setActiveStop(idx);
    if (playback.canPlay) {
      playback.seekTo(idx);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
          Location History
        </h1>
        <p className="text-[15px] text-[#52675C] mt-1">
          View Today, Yesterday, or any date&apos;s drawn GPS route line and replay movement step-by-step.
        </p>
      </div>

      {/* Map Box + Employee Names & Timeline Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-8 overflow-hidden">
          <div className="ft-panel-header px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#14221A]">
                {selectedEmp ? `${selectedEmp.name}'s Route` : "Route Map"}
              </h2>
              <p className="text-xs text-[#52675C]">
                Start (Check-In) → Waypoints →{" "}
                {stillOnDuty ? "Current (Still On Duty)" : "End (Check-Out)"}
              </p>
            </div>

            {/* Today / Yesterday Quick Buttons + Custom Date Picker */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center rounded-md bg-white border border-[#1B5139]/15 p-0.5">
                <button
                  type="button"
                  onClick={() => handleDateChange(todayIso)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                    selectedDate === todayIso
                      ? "bg-[#1B5139] text-white"
                      : "text-[#3C5648] hover:bg-[#EAF5EC]"
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => handleDateChange(yesterdayIso)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold transition-colors cursor-pointer ${
                    selectedDate === yesterdayIso
                      ? "bg-[#1B5139] text-white"
                      : "text-[#3C5648] hover:bg-[#EAF5EC]"
                  }`}
                >
                  Yesterday
                </button>
              </div>

              <div className="relative flex items-center">
                <Calendar className="h-4 w-4 text-[#1B5139] absolute left-3 pointer-events-none" />
                <Input
                  type="date"
                  value={selectedDate}
                  max={todayIso}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="h-9 pl-9 pr-3 text-sm w-40"
                  aria-label="Route history date"
                />
              </div>
            </div>
          </div>

          {/* Route Summary Bar */}
          <div className="px-4 pt-3.5 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-md bg-[#F2FAF4] border border-[#1B5139]/12 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#52675C] flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#1B5139]" /> Total Points
              </p>
              <p className="font-heading text-lg font-extrabold text-[#14221A] mt-0.5">
                {summary.totalPoints}
              </p>
            </div>
            <div className="rounded-md bg-[#F2FAF4] border border-[#1B5139]/12 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#52675C] flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-[#2E8B3D]" /> Background
              </p>
              <p className="font-heading text-lg font-extrabold text-[#1B5139] mt-0.5">
                {summary.backgroundPoints}
              </p>
            </div>
            <div className="rounded-md bg-[#F2FAF4] border border-[#1B5139]/12 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#52675C] flex items-center gap-1">
                <Route className="h-3.5 w-3.5 text-[#1B5139]" /> Distance
              </p>
              <p className="font-heading text-lg font-extrabold text-[#14221A] mt-0.5">
                {summary.totalDistanceKm} km
              </p>
            </div>
            <div className="rounded-md bg-[#F2FAF4] border border-[#1B5139]/12 px-3 py-2.5">
              <p className="text-[11px] font-semibold text-[#52675C] flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#1B5139]" /> Shift Span
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs font-bold text-[#14221A]">
                <span>{summary.checkIn}</span>
                <span>→</span>
                {summary.checkOut ? (
                  <span>{summary.checkOut}</span>
                ) : stillOnDuty && routePoints.length > 0 ? (
                  <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                    <Radio className="h-2.5 w-2.5 animate-pulse" />
                    Still On Duty
                  </Badge>
                ) : (
                  <span>—</span>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <LiveMapCanvas
              employees={[]}
              routePoints={routePoints}
              activeStopIndex={activeStop}
              isStillOnDuty={stillOnDuty}
              playbackPosition={playback.playbackPosition}
              traveledPositions={playback.traveledPositions}
              isPlayingRoute={playback.isPlaying}
              heightClass="h-[490px]"
            />

            <RoutePlaybackBar routePoints={routePoints} playback={playback} />
          </div>
        </Card>

        <Card className="lg:col-span-4 overflow-hidden">
          <div className="ft-panel-header p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold text-[#14221A]">Employees</h2>
              {loadingHistory && (
                <span className="text-xs font-semibold text-[#2E8B3D]">Loading route...</span>
              )}
            </div>
            <div className="relative">
              <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
              <Input
                placeholder="Search employee name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="p-3.5 space-y-2.5 max-h-[600px] overflow-y-auto">
            {availableEmployees.map((emp) => {
              const isSelected = emp.id === activeId;
              const empPoints = isSelected ? routePoints : [];

              return (
                <div
                  key={emp.id}
                  className={`rounded-md border transition-all overflow-hidden ${
                    isSelected
                      ? "border-[#1B5139]/40 border-l-4 border-l-[#1B5139] bg-gradient-to-br from-[#E7F5EA] to-white shadow-xs"
                      : "border-[#1B5139]/12 bg-white hover:bg-[#F4FAF5] hover:border-[#2E8B3D]/30"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectEmployee(emp.id)}
                    className="w-full text-left p-3.5 flex items-center gap-3 cursor-pointer"
                  >
                    <Avatar name={emp.name} size="md" online={emp.status === "on_duty"} />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`font-heading text-base font-bold truncate ${
                          isSelected ? "text-[#1B5139]" : "text-[#14221A]"
                        }`}
                      >
                        {emp.name}
                      </p>
                      <p className="text-sm text-[#52675C] truncate">
                        {emp.designation || emp.code}
                      </p>
                    </div>
                  </button>

                  {isSelected && (
                    <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#1B5139]/10 space-y-2">
                      {empPoints.length > 0 ? (
                        empPoints.map((pt, idx) => {
                          const tag =
                            idx === 0
                              ? "START"
                              : idx === empPoints.length - 1 && empPoints.length > 1
                              ? stillOnDuty
                                ? "LIVE"
                                : "END"
                              : `#${idx + 1}`;
                          return (
                            <button
                              key={`${pt.id}-${idx}`}
                              type="button"
                              onClick={() => handleSelectStop(idx)}
                              className={`w-full text-left px-3 py-2.5 rounded-md text-sm flex items-start gap-2.5 transition-all cursor-pointer ${
                                activeStop === idx
                                  ? "ft-btn-gradient text-white shadow-xs"
                                  : "bg-white border border-[#1B5139]/10 text-[#2A4034] hover:bg-[#E7F4EA]"
                              }`}
                            >
                              <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                  <p className="font-heading font-bold leading-tight">
                                    {pt.time || "—"}
                                  </p>
                                  <div className="flex items-center gap-1">
                                    {pt.isBackground && (
                                      <span
                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                          activeStop === idx
                                            ? "bg-white/25 text-white"
                                            : "bg-emerald-100 text-[#17592F]"
                                        }`}
                                      >
                                        Background
                                      </span>
                                    )}
                                    <span
                                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                        activeStop === idx
                                          ? "bg-white/20 text-white"
                                          : "bg-[#E7F4EA] text-[#1B5139]"
                                      }`}
                                    >
                                      {tag}
                                    </span>
                                  </div>
                                </div>
                                <p
                                  className={`text-xs mt-1 leading-snug ${
                                    activeStop === idx ? "text-white/95" : "text-[#425A4D]"
                                  }`}
                                >
                                  {pt.label}
                                </p>
                              </div>
                            </button>
                          );
                        })
                      ) : (
                        <p className="text-xs text-[#52675C] text-center py-2">
                          No route points recorded for {selectedDate}.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {availableEmployees.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-10">
                No employees available yet.
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
