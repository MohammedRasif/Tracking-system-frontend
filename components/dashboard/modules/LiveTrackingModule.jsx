"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Radio, Search, RefreshCw, MapPin } from "lucide-react";
import { setLiveEmployees } from "@/store/slices/appDataSlice";
import { useGetLiveLocationsQuery } from "@/store/api/baseApi";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

export function LiveTrackingModule() {
  const dispatch = useDispatch();
  const { employees } = useSelector((state) => state.appData);
  const { socketConnected } = useSelector((state) => state.tracking);

  const { data: liveResponse, isFetching, refetch } = useGetLiveLocationsQuery(undefined, {
    pollingInterval: socketConnected ? 0 : 4000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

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

  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          (e.name || "").toLowerCase().includes(q) ||
          (e.location?.address || "").toLowerCase().includes(q) ||
          (e.designation || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [employees, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#14221A]">
            Live GPS Map
          </h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            Real-time employee positions via Socket.IO. Click any employee to fly to their location.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant={socketConnected ? "success" : "info"} className="px-3 py-1.5">
            <Radio className="h-4 w-4 animate-pulse" />
            {socketConnected ? "Socket.IO Live" : "Auto-Sync (4s)"}
          </Badge>
          <Button variant="secondary" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 overflow-hidden flex flex-col max-h-[600px]">
          <div className="p-4 border-b border-[#1B5139]/10 bg-gradient-to-r from-[#F2FAF4] to-white">
            <div className="relative">
              <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
              <Input
                placeholder="Search name or area..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <div className="p-3.5 flex-1 overflow-y-auto space-y-2.5">
            {filtered.map((emp) => {
              const active = selectedId === emp.id;
              return (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setSelectedId(emp.id)}
                  className={`w-full text-left p-4 rounded-md border transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-[#E4F4E7] to-[#F2FAF4] border-[#1B5139]/40 border-l-4 border-l-[#1B5139] shadow-xs"
                      : "bg-white border-[#1B5139]/12 hover:bg-[#F4FAF5] hover:border-[#2E8B3D]/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={emp.name} size="md" online={emp.status === "on_duty"} />
                      <div className="min-w-0">
                        <p className="font-heading text-base font-bold text-[#14221A] truncate">
                          {emp.name}
                        </p>
                        <p className="text-sm text-[#52675C] truncate">
                          {emp.designation || emp.code}
                        </p>
                      </div>
                    </div>
                    <Badge variant={emp.status === "on_duty" ? "success" : "secondary"}>
                      {emp.status === "on_duty" ? "Live" : emp.attendanceStatus}
                    </Badge>
                  </div>

                  <p className="mt-3 text-sm text-[#2A4235] flex items-center gap-2 truncate pt-2.5 border-t border-[#1B5139]/8">
                    <MapPin className="h-4 w-4 text-[#1B5139] shrink-0" />
                    {emp.location?.address ||
                      (typeof emp.location?.lat === "number"
                        ? `${emp.location.lat.toFixed(5)}, ${emp.location.lng.toFixed(5)}`
                        : "Waiting for GPS...")}
                  </p>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-10">
                No live employee locations available yet.
              </p>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-8 p-4">
          <LiveMapCanvas
            employees={filtered}
            selectedId={selectedId}
            onSelectEmployee={setSelectedId}
            heightClass="h-[568px]"
          />
        </Card>
      </div>
    </div>
  );
}
