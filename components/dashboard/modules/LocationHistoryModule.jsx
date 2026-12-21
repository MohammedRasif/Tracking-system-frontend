"use client";

import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { Calendar, MapPin, Search } from "lucide-react";
import { useGetLocationHistoryQuery } from "@/store/api/baseApi";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

/**
 * Daily Route History:
 * Fetches GET /api/v1/locations/history/:employeeId?date=YYYY-MM-DD
 * Renders real Leaflet Polyline with Start (Check-In), Stop, and End (Check-Out) markers
 * beside the clean Employee Names list (no top distance/tracking/stops cards).
 */
export function LocationHistoryModule({ role = "admin" }) {
  const { employees, routeHistory } = useSelector((state) => state.appData);
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );

  const availableEmployees = useMemo(() => {
    return employees.filter((emp) => {
      if (role === "manager" && emp.team !== "Dhaka North") return false;
      if (search.trim()) {
        return emp.name.toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
  }, [employees, role, search]);

  const [selectedEmpId, setSelectedEmpId] = useState("emp-101");
  const [activeStop, setActiveStop] = useState(0);

  const activeId = availableEmployees.some((e) => e.id === selectedEmpId)
    ? selectedEmpId
    : availableEmployees[0]?.id || "emp-101";

  const { data: historyResponse } = useGetLocationHistoryQuery({
    employeeId: activeId,
    date: selectedDate,
  });

  const routePoints = useMemo(() => {
    const apiPoints =
      historyResponse?.points ||
      historyResponse?.data?.points ||
      (Array.isArray(historyResponse?.data) ? historyResponse.data : null);
    if (apiPoints && apiPoints.length > 0) return apiPoints;
    return routeHistory[activeId]?.points || routeHistory["emp-101"]?.points || [];
  }, [historyResponse, routeHistory, activeId]);

  const selectedEmp = employees.find((e) => e.id === activeId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
          Location History
        </h1>
        <p className="text-[15px] text-[#52675C] mt-1">
          Select an employee name and date to view their daily route polyline on the map.
        </p>
      </div>

      {/* Map Box + Employee Names Box */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-8 overflow-hidden">
          <div className="ft-panel-header px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-[#14221A]">
                {selectedEmp ? `${selectedEmp.name}'s Route` : "Route Map"}
              </h2>
              <p className="text-xs text-[#52675C]">
                Start (Check-In) → Waypoints → Latest / End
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
          <div className="p-4">
            <LiveMapCanvas
              employees={[]}
              routePoints={routePoints}
              activeStopIndex={activeStop}
              heightClass="h-[545px]"
            />
          </div>
        </Card>

        <Card className="lg:col-span-4 overflow-hidden">
          <div className="ft-panel-header p-4 space-y-3">
            <h2 className="font-heading text-lg font-bold text-[#14221A]">Employees</h2>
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

          <div className="p-3.5 space-y-2.5 max-h-[505px] overflow-y-auto">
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
                      <p className="text-sm text-[#52675C] truncate">{emp.designation}</p>
                    </div>
                  </button>

                  {isSelected && empPoints.length > 0 && (
                    <div className="px-3.5 pb-3.5 pt-2.5 border-t border-[#1B5139]/10 space-y-2">
                      {empPoints.map((pt, idx) => {
                        const tag =
                          idx === 0
                            ? "START"
                            : idx === empPoints.length - 1 && empPoints.length > 1
                            ? "END"
                            : `#${idx + 1}`;
                        return (
                          <button
                            key={`${pt.time}-${idx}`}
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
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-heading font-bold leading-tight">{pt.time}</p>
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
                              <p
                                className={`text-xs mt-0.5 truncate ${
                                  activeStop === idx ? "text-white/90" : "text-[#52675C]"
                                }`}
                              >
                                {pt.label}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {availableEmployees.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-8">No employees found.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
