"use client";

import React, { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Download, Search, CheckCircle2, Clock, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function AttendanceModule({ role = "admin" }) {
  const { attendance } = useSelector((state) => state.appData);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filtered = useMemo(() => {
    return attendance.filter((row) => {
      if (role === "manager" && row.team !== "Dhaka North") return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          row.employeeName.toLowerCase().includes(q) ||
          row.location.toLowerCase().includes(q) ||
          row.date.includes(q)
        );
      }
      return true;
    });
  }, [attendance, role, statusFilter, search]);

  const handleExportCsv = () => {
    const header = "Employee,Date,Check In,Check Out,Total Hours,Status,Location,GPS Accuracy\n";
    const rows = filtered
      .map(
        (r) =>
          `"${r.employeeName}","${r.date}","${r.checkIn}","${r.checkOut}","${r.totalHours}","${r.status}","${r.location}","${r.gpsAccuracy}"`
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#14221A]">Attendance</h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            GPS-verified check-in and check-out logs with working hours.
          </p>
        </div>
        <Button onClick={handleExportCsv}>
          <Download className="h-4.5 w-4.5" />
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Records", val: filtered.length },
          {
            label: "On Duty / Present",
            val: filtered.filter(
              (a) => a.status === "On Duty" || a.status === "Present" || a.status === "Completed"
            ).length,
          },
          { label: "Late Arrivals", val: filtered.filter((a) => a.status === "Late").length },
          { label: "Absent", val: filtered.filter((a) => a.status === "Absent").length },
        ].map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-sm font-medium text-[#52675C]">{s.label}</p>
            <p className="mt-2 text-3xl font-bold text-[#14221A]">{s.val}</p>
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search className="h-4.5 w-4.5 text-[#52675C] absolute left-3.5 top-3.5" />
            <Input
              placeholder="Search employee name, area, or date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="md:col-span-4">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="On Duty">On Duty</option>
              <option value="Present">Present</option>
              <option value="Completed">Completed</option>
              <option value="Late">Late</option>
              <option value="Absent">Absent</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Check In</TableHead>
              <TableHead>Check Out</TableHead>
              <TableHead>Total Hrs</TableHead>
              <TableHead>GPS Verification</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-semibold text-[#14221A]">
                  {row.employeeName}
                  <p className="text-xs font-normal text-[#52675C]">{row.team}</p>
                </TableCell>
                <TableCell className="text-sm text-[#2E4639]">{row.date}</TableCell>
                <TableCell className="text-sm font-semibold text-[#1B5139]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> {row.checkIn}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-[#2E4639]">{row.checkOut}</TableCell>
                <TableCell className="text-sm font-semibold text-[#14221A]">
                  {row.totalHours}
                </TableCell>
                <TableCell>
                  <div className="text-sm text-[#2E4639] flex items-center gap-1.5">
                    {row.verified ? (
                      <CheckCircle2 className="h-4 w-4 text-[#2E8B3D] shrink-0" />
                    ) : (
                      <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span className="truncate max-w-[200px]">{row.location}</span>
                    {row.verified && (
                      <span className="text-xs text-[#52675C]">({row.gpsAccuracy})</span>
                    )}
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
