"use client";

import React, { useState } from "react";
import { useSelector } from "react-redux";
import { MapPin, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

/**
 * Simplified Location History:
 * Clean Map + Employee Names list beside it (no top distance/tracking/stops cards).
 */
export function LocationHistoryModule({ role = "admin" }) {
  const { employees, routeHistory } = useSelector((state) => state.appData);
  const [search, setSearch] = useState("");

  const availableEmployees = employees.filter((emp) => {
    if (!routeHistory[emp.id]) return false;
    if (role === "manager" && emp.team !== "Dhaka North") return false;
    if (search.trim()) {
      return emp.name.toLowerCase().includes(search.toLowerCase());
    }
    return true;
  });

  const [selectedEmpId, setSelectedEmpId] = useState(
    availableEmployees[0]?.id || "emp-101"
  );
  const [activeStop, setActiveStop] = useState(0);

  const activeId = routeHistory[selectedEmpId]
    ? selectedEmpId
    : availableEmployees[0]?.id || "emp-101";

  const route = routeHistory[activeId] || routeHistory["emp-101"];
  const selectedEmp = employees.find((e) => e.id === activeId);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#14221A]">Location History</h1>
        <p className="text-[15px] text-[#52675C] mt-1">
          Select an employee name beside the map to inspect their route.
        </p>
      </div>

      {/* Just Map + Employee Names List beside it */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card className="lg:col-span-8 p-4">
          <LiveMapCanvas
            employees={selectedEmp ? [selectedEmp] : []}
            routePoints={route?.points || []}
            activeStopIndex={activeStop}
            heightClass="h-[560px]"
          />
        </Card>

        <Card className="lg:col-span-4 p-4 space-y-3.5">
          <div className="relative">
            <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
            <Input
              placeholder="Search employee name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          <div className="space-y-2 max-h-[485px] overflow-y-auto pr-1">
            {availableEmployees.map((emp) => {
              const isSelected = emp.id === activeId;
              const empPoints = routeHistory[emp.id]?.points || [];

              return (
                <div
                  key={emp.id}
                  className={`rounded-md border transition-all overflow-hidden ${
                    isSelected
                      ? "border-[#1B5139]/40 bg-gradient-to-br from-[#EAF6EC] to-white shadow-xs"
                      : "border-[#1B5139]/10 bg-white hover:bg-[#F4FAF5]"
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
                        className={`text-base font-semibold truncate ${
                          isSelected ? "text-[#1B5139]" : "text-[#14221A]"
                        }`}
                      >
                        {emp.name}
                      </p>
                      <p className="text-sm text-[#52675C] truncate">{emp.designation}</p>
                    </div>
                  </button>

                  {isSelected && empPoints.length > 0 && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-[#1B5139]/10 space-y-1.5">
                      {empPoints.map((pt, idx) => (
                        <button
                          key={`${pt.time}-${idx}`}
                          type="button"
                          onClick={() => setActiveStop(idx)}
                          className={`w-full text-left px-3 py-2 rounded-md text-sm flex items-start gap-2.5 transition-colors cursor-pointer ${
                            activeStop === idx
                              ? "ft-btn-gradient text-white"
                              : "bg-white text-[#2A4034] hover:bg-[#E7F4EA]"
                          }`}
                        >
                          <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="font-semibold leading-tight">{pt.time}</p>
                            <p
                              className={`text-xs mt-0.5 truncate ${
                                activeStop === idx ? "text-white/90" : "text-[#52675C]"
                              }`}
                            >
                              {pt.label}
                            </p>
                          </div>
                        </button>
                      ))}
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
