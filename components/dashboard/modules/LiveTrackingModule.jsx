"use client";

import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Radio, Search, RefreshCw, Navigation, Battery, MapPin } from "lucide-react";
import { simulateLiveMovementTick } from "@/store/slices/appDataSlice";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";
import { formatRelativeTime } from "@/lib/utils";

export function LiveTrackingModule({ role = "admin" }) {
  const dispatch = useDispatch();
  const { employees } = useSelector((state) => state.appData);
  const { socketConnected, socketMode } = useSelector((state) => state.tracking);

  const [selectedId, setSelectedId] = useState("emp-101");
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("on_duty");

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (role === "manager" && e.team !== "Dhaka North") return false;
      if (filterMode === "on_duty" && e.status !== "on_duty") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          e.name.toLowerCase().includes(q) ||
          e.location.address.toLowerCase().includes(q) ||
          e.designation.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [employees, role, filterMode, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14221A]">Live GPS Map</h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            Real-time locations, GPS accuracy, speed, and last update timestamps.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant={socketConnected ? "success" : "warning"} className="px-3 py-1.5">
            <Radio className="h-4 w-4 animate-pulse" />
            {socketMode === "live" ? "Socket.IO Live" : "Live Stream"}
          </Badge>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => dispatch(simulateLiveMovementTick())}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 p-4 flex flex-col gap-3 max-h-[600px]">
          <div className="relative">
            <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
            <Input
              placeholder="Search name or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterMode} onChange={(e) => setFilterMode(e.target.value)}>
            <option value="on_duty">On Duty Only</option>
            <option value="all">All Employees</option>
          </Select>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {filtered.map((emp) => {
              const active = selectedId === emp.id;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setSelectedId(emp.id)}
                  className={`w-full text-left p-3.5 rounded-md border transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-[#E4F3E7] to-[#EFF8F1] border-[#1B5139]/40 shadow-xs"
                      : "bg-white border-[#1B5139]/10 hover:bg-[#F3F9F4]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.name} size="md" online={emp.status === "on_duty"} />
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#14221A] truncate">
                          {emp.name}
                        </p>
                        <p className="text-sm text-[#52675C] truncate">{emp.designation}</p>
                      </div>
                    </div>
                    <Badge variant={emp.status === "on_duty" ? "success" : "secondary"}>
                      {emp.status === "on_duty" ? "Live" : emp.attendanceStatus}
                    </Badge>
                  </div>

                  <p className="mt-2.5 text-sm text-[#2E4639] flex items-center gap-1.5 truncate">
                    <MapPin className="h-4 w-4 text-[#1B5139] shrink-0" />
                    {emp.location.address}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs text-[#52675C]">
                    <span className="inline-flex items-center gap-1">
                      <Navigation className="h-3.5 w-3.5 text-[#2E8B3D]" /> ±{emp.location.accuracy}m
                    </span>
                    <span>{emp.location.speedKmh || 0} km/h</span>
                    <span className="inline-flex items-center gap-1">
                      <Battery className="h-3.5 w-3.5" /> {emp.battery || 80}%
                    </span>
                    <span>{formatRelativeTime(emp.location.updatedAt)}</span>
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-8">No employees found.</p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-8 p-4">
          <LiveMapCanvas
            employees={filtered}
            selectedId={selectedId}
            onSelectEmployee={setSelectedId}
            heightClass="h-[560px]"
          />
        </Card>
      </div>
    </div>
  );
}
