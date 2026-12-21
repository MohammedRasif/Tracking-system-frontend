"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Calendar, MapPin, Search, Route, Radio, Clock, Layers } from "lucide-react";
import { setLiveEmployees } from "@/store/slices/appDataSlice";
import {
  useGetLiveLocationsQuery,
  useGetLocationHistoryQuery,
} from "@/store/api/baseApi";
import { parseRouteHistoryResponse } from "@/lib/routeHistory";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

export function LocationHistoryModule() {
  const dispatch = useDispatch();
  const { employees } = useSelector((state) => state.appData);
  const { data: liveResponse } = useGetLiveLocationsQuery();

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

  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );

  const availableEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (search.trim()) {
        return (emp.name || "").toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
  }, [employees, search]);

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

  const selectedEmp = employees.find((e) => e.id === activeId);
  const stillOnDuty = summary.isStillOnDuty || selectedEmp?.status === "on_duty";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
          Location History
        </h1>
        <p className="text-[15px] text-[#52675C] mt-1">
          Full Check-In to Check-Out route polyline and chronological street address timeline.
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
            <div className="relative flex items-center">
              <Calendar className="h-4 w-4 text-[#1B5139] absolute left-3 pointer-events-none" />
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setSelectedDate(e.target.value);
                  setActiveStop(0);
                }}
                className="h-9 pl-9 pr-3 text-sm w-44"
                aria-label="Route history date"
              />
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

          <div className="p-4">
            <LiveMapCanvas
              employees={[]}
              routePoints={routePoints}
              activeStopIndex={activeStop}
              isStillOnDuty={stillOnDuty}
              heightClass="h-[510px]"
            />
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

          <div className="p-3.5 space-y-2.5 max-h-[580px] overflow-y-auto">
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
                    onClick={() => {
                      setSelectedEmpId(emp.id);
                      setActiveStop(0);
                    }}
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
                              onClick={() => setActiveStop(idx)}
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
