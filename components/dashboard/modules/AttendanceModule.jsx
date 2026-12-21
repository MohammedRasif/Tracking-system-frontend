"use client";

import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Download,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  ClipboardList,
  UserCheck,
  AlertTriangle,
  UserX,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function AttendanceModule({ role = "admin" }) {
  const { attendance } = useSelector((state) => state.appData);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return attendance.filter((row) => {
      if (role === "manager" && row.team !== "Dhaka North") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          row.employeeName.toLowerCase().includes(q) ||
          row.location.toLowerCase().includes(q) ||
          row.status.toLowerCase().includes(q) ||
          row.date.includes(q)
        );
      }
      return true;
    });
  }, [attendance, role, search]);

  const handleExportCsv = () => {
    const header = "Employee,Date,Check In,Check Out,Total Hours,Status,Location\n";
    const rows = filtered
      .map(
        (r) =>
          `"${r.employeeName}","${r.date}","${r.checkIn}","${r.checkOut}","${r.totalHours}","${r.status}","${r.location}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fieldtrack-attendance-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Attendance CSV downloaded");
  };

  const badgeVariant = (status) => {
    if (status === "On Duty" || status === "Present" || status === "Completed") return "success";
    if (status === "Late") return "warning";
    return "danger";
  };

  const summaryBoxes = [
    {
      label: "Total Records",
      val: filtered.length,
      icon: ClipboardList,
      tone: "bg-gradient-to-br from-[#1B5139] to-[#2B7A47] text-white",
    },
    {
      label: "On Duty / Present",
      val: filtered.filter(
        (a) => a.status === "On Duty" || a.status === "Present" || a.status === "Completed"
      ).length,
      icon: UserCheck,
      tone: "bg-gradient-to-br from-[#267A37] to-[#42AC47] text-white",
    },
    {
      label: "Late Arrivals",
      val: filtered.filter((a) => a.status === "Late").length,
      icon: AlertTriangle,
      tone: "bg-gradient-to-br from-amber-500 to-orange-500 text-white",
    },
    {
      label: "Absent",
      val: filtered.filter((a) => a.status === "Absent").length,
      icon: UserX,
      tone: "bg-gradient-to-br from-rose-500 to-red-600 text-white",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
            Attendance
          </h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            GPS-verified check-in and check-out logs with working hours.
          </p>
        </div>
        <Button onClick={handleExportCsv}>
          <Download className="h-4.5 w-4.5" />
          Export CSV
        </Button>
      </div>

      {/* 4 Stylish Stat Boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {summaryBoxes.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="ft-stat-box rounded-md p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-heading text-base font-semibold text-[#3C5648]">{s.label}</p>
                <div
                  className={`h-10 w-10 rounded-md flex items-center justify-center shrink-0 shadow-xs ${s.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="font-heading mt-3 text-4xl font-bold tracking-tight text-[#14221A]">
                {s.val}
              </p>
            </div>
          );
        })}
      </div>

      {/* Clean Search Bar Box (no removed Select dropdown) */}
      <Card className="p-4">
        <div className="relative">
          <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
          <Input
            placeholder="Search by employee name, area, status, or date..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </Card>

      {/* Stylish Table Box */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Check In</TableHead>
              <TableHead>Check Out</TableHead>
              <TableHead>Total Hrs</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-semibold text-[#14221A]">
                  <span className="font-heading text-base font-bold">{row.employeeName}</span>
                  <p className="text-xs font-normal text-[#52675C]">{row.team}</p>
                </TableCell>
                <TableCell className="text-sm text-[#2E4639]">{row.date}</TableCell>
                <TableCell className="text-sm font-semibold text-[#1B5139]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> {row.checkIn}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-[#2E4639]">{row.checkOut}</TableCell>
                <TableCell className="font-heading text-[15px] font-bold text-[#14221A]">
                  {row.totalHours}
                </TableCell>
                <TableCell>
                  <div className="text-sm text-[#2E4639] flex items-center gap-1.5">
                    {row.verified ? (
                      <CheckCircle2 className="h-4 w-4 text-[#2E8B3D] shrink-0" />
                    ) : (
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate max-w-[220px]">{row.location}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={badgeVariant(row.status)}>{row.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
