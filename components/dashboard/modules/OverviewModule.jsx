"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDispatch, useSelector } from "react-redux";
import { Users, UserCheck, Radio, UserX, ArrowUpRight, MapPin, Clock } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { setLiveEmployees } from "@/store/slices/appDataSlice";
import {
  useGetDashboardOverviewQuery,
  useGetLiveLocationsQuery,
} from "@/store/api/baseApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

export function OverviewModule({ role = "admin" }) {
  const dispatch = useDispatch();
  const { employees, liveNotifications } = useSelector((state) => state.appData);
  const user = useSelector((state) => state.auth.user);
  const { socketConnected } = useSelector((state) => state.tracking);
  const [selectedMapEmp, setSelectedMapEmp] = useState(null);

  const { data: overviewRes, isLoading: loadingOverview } = useGetDashboardOverviewQuery(undefined, {
    pollingInterval: socketConnected ? 0 : 4000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const { data: liveResponse } = useGetLiveLocationsQuery(undefined, {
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

  const overview = overviewRes?.data || overviewRes || {};

  const stats = useMemo(() => {
    const apiStats = overviewRes?.data?.stats || overviewRes?.stats || {};
    const total = apiStats.totalEmployees ?? employees.length;
    const active =
      apiStats.activeEmployees ??
      employees.filter((e) => e.status === "on_duty" || e.status === "active").length;
    const onDuty =
      apiStats.onDutyEmployees ?? employees.filter((e) => e.status === "on_duty").length;
    const present =
      apiStats.presentCount ?? employees.filter((e) => e.attendanceStatus === "Present").length;
    const absent =
      apiStats.absentCount ??
      employees.filter((e) => e.attendanceStatus === "Absent" || e.status === "absent").length;
    return { total, active, onDuty, present, absent };
  }, [overviewRes, employees]);

  const weeklyAttendance = Array.isArray(overview.weeklyAttendance)
    ? overview.weeklyAttendance
    : [];

  const recentNotifications = useMemo(() => {
    const fromApi = Array.isArray(overview.recentNotifications)
      ? overview.recentNotifications
      : [];
    return [...liveNotifications, ...fromApi].slice(0, 4);
  }, [liveNotifications, overview.recentNotifications]);

  const basePath = role === "manager" ? "/manager" : "/admin";

  const kpiCards = [
    {
      label: "Total Employees",
      value: loadingOverview ? "…" : stats.total,
      sub: role === "manager" ? "Assigned to your team" : "Registered workforce",
      icon: Users,
      tone: "bg-gradient-to-br from-[#1B5139] to-[#2B7A47] text-white",
      glow: "bg-[#2E8B3D]/12",
    },
    {
      label: "Active Employees",
      value: loadingOverview ? "…" : stats.active,
      sub:
        stats.total > 0
          ? `${Math.round((stats.active / stats.total) * 100)}% active today`
          : "Waiting for check-ins",
      icon: UserCheck,
      tone: "bg-gradient-to-br from-[#267A37] to-[#42AC47] text-white",
      glow: "bg-[#45B248]/14",
    },
    {
      label: "Employees on Duty",
      value: loadingOverview ? "…" : stats.onDuty,
      sub: "Live GPS broadcasting",
      icon: Radio,
      tone: "bg-gradient-to-br from-[#164731] to-[#329346] text-white",
      glow: "bg-[#1B5139]/12",
    },
    {
      label: "Present / Absent",
      value: loadingOverview ? "…" : `${stats.present} / ${stats.absent}`,
      sub: `${stats.absent} not checked in`,
      icon: UserX,
      tone: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
      glow: "bg-amber-400/15",
    },
  ];

  const visibleOnDuty = employees.filter(
    (e) => e.status === "on_duty" || e.status === "active"
  );

  return (
    <div className="space-y-6">
      {/* Emerald Gradient Hero Banner */}
      <div className="ft-hero-gradient ft-shimmer-layer animate-enter-1 rounded-md p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="pointer-events-none absolute -top-14 -right-14 h-48 w-48 rounded-full bg-[#8CE65C]/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

        <div className="relative z-10">
          <span className="inline-flex items-center gap-2 rounded-md bg-white/15 backdrop-blur-xs border border-white/15 px-3 py-1 text-xs font-semibold text-[#C6F6D5]">
            <span className="h-2 w-2 rounded-full bg-[#8CE65C] animate-pulse" />
            Live Field Tracking
          </span>
          <h1 className="font-heading mt-3 text-3xl sm:text-4xl font-bold tracking-tight">
            Welcome back, {(user?.name || "User").split(" ")[0]}
          </h1>
          <p className="mt-2 text-base text-white/85 max-w-xl">
            {role === "manager"
              ? "Monitor your team's live GPS locations, attendance, and field visits."
              : "Track live employee locations, daily attendance, routes, and field visits in real time."}
          </p>
        </div>

        <Link
          href={`${basePath}/live-tracking`}
          className="relative z-10 inline-flex items-center gap-2 rounded-md bg-white hover:bg-[#EDF7EF] text-[#1B5139] text-[15px] font-bold px-5 py-3.5 shadow-md transition-all self-start sm:self-auto shrink-0"
        >
          <MapPin className="h-5 w-5" />
          Open Live Map
          <ArrowUpRight className="h-4.5 w-4.5" />
        </Link>
      </div>

      {/* 4 Elevated KPI Boxes */}
      <div className="animate-enter-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="ft-stat-box rounded-md p-6">
              <div
                className={`pointer-events-none absolute -top-8 -right-8 h-28 w-28 rounded-full blur-xl ${kpi.glow}`}
              />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <span className="font-heading text-[18px] font-semibold text-[#3C5648]">
                  {kpi.label}
                </span>
                <div
                  className={`h-12 w-12 rounded-md flex items-center justify-center shrink-0 shadow-sm ring-4 ring-white/80 ${kpi.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="font-heading relative z-10 mt-3.5 text-5xl font-bold tracking-tight text-[#14221A]">
                {kpi.value}
              </p>
              <p className="relative z-10 mt-2 text-[16px] text-[#52675C]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Live Map + On-Duty List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 overflow-hidden">
          <CardHeader className="ft-panel-header flex flex-row items-center justify-between">
            <div>
              <CardTitle>Live Employee Locations</CardTitle>
              <CardDescription>Click any pin to view current area and status</CardDescription>
            </div>
            <Link
              href={`${basePath}/live-tracking`}
              className="text-sm font-semibold text-[#1B5139] hover:underline inline-flex items-center gap-1"
            >
              Full Map <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent className="p-4">
            <LiveMapCanvas
              employees={visibleOnDuty}
              selectedId={selectedMapEmp}
              onSelectEmployee={setSelectedMapEmp}
              heightClass="h-[375px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 flex flex-col overflow-hidden">
          <CardHeader className="ft-panel-header">
            <CardTitle>Employees on Duty</CardTitle>
            <CardDescription>Select a name to locate on map</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5 flex-1 overflow-y-auto max-h-[405px]">
            {visibleOnDuty.map((emp) => (
              <button
                key={emp.id}
                type="button"
                onClick={() => setSelectedMapEmp(emp.id)}
                className={`w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-md border transition-all cursor-pointer ${
                  selectedMapEmp === emp.id
                    ? "bg-gradient-to-r from-[#E2F3E6] to-[#F3FAF4] border-[#1B5139]/40 border-l-4 border-l-[#1B5139] shadow-xs"
                    : "bg-white border-[#1B5139]/10 hover:bg-[#F3F9F4] hover:border-[#2E8B3D]/25"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={emp.name} size="md" online={emp.status === "on_duty"} />
                  <div className="min-w-0">
                    <p className="font-heading text-base font-bold text-[#14221A] truncate">
                      {emp.name}
                    </p>
                    <p className="text-sm text-[#52675C] truncate">
                      {emp.location?.address || "GPS Active"}
                    </p>
                  </div>
                </div>
                <Badge variant={emp.status === "on_duty" ? "success" : "secondary"}>
                  {emp.status === "on_duty" ? "On Duty" : "Active"}
                </Badge>
              </button>
            ))}
            {visibleOnDuty.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-10">
                No employees currently on duty.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader className="ft-panel-header">
            <CardTitle>Weekly Attendance</CardTitle>
            <CardDescription>Present vs absent breakdown across the week</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            {weeklyAttendance.length > 0 ? (
              <div className="h-[275px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyAttendance} barGap={8}>
                    <defs>
                      <linearGradient id="presentBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#349E44" />
                        <stop offset="100%" stopColor="#1B5139" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2ECE4" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 13, fill: "#4B6356" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 13, fill: "#4B6356" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "6px",
                        border: "1px solid rgba(27,81,57,0.18)",
                        fontSize: "13px",
                      }}
                    />
                    <Bar dataKey="present" name="Present" fill="url(#presentBarGrad)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="absent" name="Absent" fill="#E59866" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[275px] flex items-center justify-center text-sm text-[#52675C]">
                No weekly attendance statistics available yet.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 overflow-hidden">
          <CardHeader className="ft-panel-header flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Updates</CardTitle>
              <CardDescription>Latest GPS check-ins and field visits</CardDescription>
            </div>
            <Link
              href={`${basePath}/notifications`}
              className="text-sm font-semibold text-[#1B5139] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {recentNotifications.map((n, idx) => (
              <div
                key={n.id || n._id || idx}
                className="flex items-start gap-3.5 p-3.5 rounded-md bg-gradient-to-r from-[#F3FAF4] to-white border border-[#1B5139]/12 border-l-3 border-l-[#2E8B3D]"
              >
                <div className="h-9 w-9 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0">
                  <Clock className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-heading text-[15px] font-bold text-[#14221A]">{n.title}</p>
                    <span className="text-xs text-[#52675C]">{n.time || ""}</span>
                  </div>
                  <p className="text-sm text-[#52675C] mt-0.5">{n.message}</p>
                </div>
              </div>
            ))}
            {recentNotifications.length === 0 && (
              <p className="text-center text-sm text-[#52675C] py-10">No recent updates yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
