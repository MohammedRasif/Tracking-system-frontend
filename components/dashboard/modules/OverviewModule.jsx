"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSelector } from "react-redux";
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
import { WEEKLY_ATTENDANCE_STATS } from "@/lib/mockData";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";
import { formatRelativeTime } from "@/lib/utils";

export function OverviewModule({ role = "admin" }) {
  const { employees, notifications } = useSelector((state) => state.appData);
  const user = useSelector((state) => state.auth.user);
  const [selectedMapEmp, setSelectedMapEmp] = useState("emp-101");

  const scopedEmployees = useMemo(() => {
    if (role === "manager") {
      return employees.filter((e) => e.team === "Dhaka North");
    }
    return employees;
  }, [employees, role]);

  const stats = useMemo(() => {
    const total = scopedEmployees.length;
    const active = scopedEmployees.filter(
      (e) => e.status === "on_duty" || e.status === "active"
    ).length;
    const onDuty = scopedEmployees.filter((e) => e.status === "on_duty").length;
    const present = scopedEmployees.filter((e) => e.attendanceStatus === "Present").length;
    const absent = scopedEmployees.filter(
      (e) => e.attendanceStatus === "Absent" || e.attendanceStatus === "On Leave"
    ).length;
    return { total, active, onDuty, present, absent };
  }, [scopedEmployees]);

  const basePath = role === "manager" ? "/manager" : "/admin";

  const kpiCards = [
    {
      label: "Total Employees",
      value: stats.total,
      sub: role === "manager" ? "Assigned to Dhaka North" : "Active workforce",
      icon: Users,
      tone: "bg-gradient-to-br from-[#1B5139] to-[#2B7A47] text-white",
    },
    {
      label: "Active Employees",
      value: stats.active,
      sub: `${Math.round((stats.active / Math.max(1, stats.total)) * 100)}% checked in today`,
      icon: UserCheck,
      tone: "bg-gradient-to-br from-[#267A37] to-[#42AC47] text-white",
    },
    {
      label: "Employees on Duty",
      value: stats.onDuty,
      sub: "Live GPS broadcasting",
      icon: Radio,
      tone: "bg-gradient-to-br from-[#164731] to-[#329346] text-white",
    },
    {
      label: "Present / Absent",
      value: `${stats.present} / ${stats.absent}`,
      sub: `${stats.absent} not checked in`,
      icon: UserX,
      tone: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Fancy Emerald Gradient Hero Banner */}
      <div className="ft-hero-gradient rounded-md p-6 sm:p-7 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-2 rounded-md bg-white/15 px-3 py-1 text-xs font-semibold text-[#C6F6D5]">
            <span className="h-2 w-2 rounded-full bg-[#8CE65C] animate-pulse" />
            Live Field Tracking Active
          </span>
          <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, {(user?.name || "Admin").split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-[15px] text-white/85 max-w-xl">
            {role === "manager"
              ? "Monitor your Dhaka North team's live GPS locations, attendance, and field visits."
              : "Track live employee locations, daily attendance, routes, and field visits in real time."}
          </p>
        </div>
        <Link
          href={`${basePath}/live-tracking`}
          className="inline-flex items-center gap-2 rounded-md bg-white hover:bg-[#EDF7EF] text-[#1B5139] text-[15px] font-semibold px-5 py-3 shadow-sm transition-colors self-start sm:self-auto shrink-0"
        >
          <MapPin className="h-5 w-5" />
          Open Live Map
          <ArrowUpRight className="h-4.5 w-4.5" />
        </Link>
      </div>

      {/* 4 Elevated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[15px] font-semibold text-[#476053]">{kpi.label}</span>
                <div
                  className={`h-11 w-11 rounded-md flex items-center justify-center shrink-0 shadow-xs ${kpi.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold text-[#14221A]">{kpi.value}</p>
              <p className="mt-1.5 text-sm text-[#52675C]">{kpi.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Live Map + On-Duty List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Live Employee Locations</CardTitle>
              <CardDescription>Click any pin to see current area, speed, and GPS accuracy</CardDescription>
            </div>
            <Link
              href={`${basePath}/live-tracking`}
              className="text-sm font-semibold text-[#1B5139] hover:underline inline-flex items-center gap-1"
            >
              Full Map <ArrowUpRight className="h-4 w-4" />
            </Link>
          </CardHeader>
          <CardContent>
            <LiveMapCanvas
              employees={scopedEmployees.filter(
                (e) => e.status === "on_duty" || e.status === "active"
              )}
              selectedId={selectedMapEmp}
              onSelectEmployee={setSelectedMapEmp}
              heightClass="h-[370px]"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 flex flex-col">
          <CardHeader>
            <CardTitle>Employees on Duty</CardTitle>
            <CardDescription>Select a name to locate on map</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 flex-1 overflow-y-auto max-h-[385px]">
            {scopedEmployees
              .filter((e) => e.status === "on_duty" || e.status === "active")
              .map((emp) => (
                <button
                  key={emp.id}
                  type="button"
                  onClick={() => setSelectedMapEmp(emp.id)}
                  className={`w-full text-left flex items-center justify-between gap-3 p-3.5 rounded-md border transition-all cursor-pointer ${
                    selectedMapEmp === emp.id
                      ? "bg-gradient-to-r from-[#E4F3E7] to-[#EFF8F1] border-[#1B5139]/40 shadow-xs"
                      : "bg-white border-[#1B5139]/10 hover:bg-[#F3F9F4]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={emp.name} size="md" online={emp.status === "on_duty"} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#14221A] truncate">{emp.name}</p>
                      <p className="text-sm text-[#52675C] truncate">{emp.location.address}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <Badge variant={emp.status === "on_duty" ? "success" : "secondary"}>
                      {emp.status === "on_duty" ? `±${emp.location.accuracy}m` : "Active"}
                    </Badge>
                    <p className="text-xs text-[#52675C] mt-1">
                      {formatRelativeTime(emp.location.updatedAt)}
                    </p>
                  </div>
                </button>
              ))}
          </CardContent>
        </Card>
      </div>

      {/* Attendance Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Weekly Attendance</CardTitle>
            <CardDescription>Present vs absent breakdown across the week</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={WEEKLY_ATTENDANCE_STATS} barGap={8}>
                  <defs>
                    <linearGradient id="presentBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2E8B3D" />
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
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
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
          <CardContent className="space-y-3">
            {notifications.slice(0, 4).map((n) => (
              <div
                key={n.id}
                className="flex items-start gap-3 p-3.5 rounded-md bg-gradient-to-r from-[#F4FAF5] to-white border border-[#1B5139]/10"
              >
                <div className="h-9 w-9 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0">
                  <Clock className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#14221A]">{n.title}</p>
                    <span className="text-xs text-[#52675C]">{n.time}</span>
                  </div>
                  <p className="text-sm text-[#52675C] mt-0.5">{n.message}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
