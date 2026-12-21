"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Briefcase, Clock, MapPin, CheckCircle2 } from "lucide-react";
import { addFieldVisit, completeFieldVisit } from "@/store/slices/appDataSlice";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";

function EmployeeUpdatesInner() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "attendance" ? "attendance" : "visits";
  const [tab, setTab] = useState(initialTab);

  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const tracking = useSelector((state) => state.tracking);
  const { fieldVisits, attendance } = useSelector((state) => state.appData);

  const [visitForm, setVisitForm] = useState({
    clientName: "",
    purpose: "",
    address: "",
    notes: "",
  });

  const empName = user?.name || "Rose Akter";
  const myVisits = fieldVisits.filter((v) => v.employeeId === "emp-101" || v.employeeName === empName);
  const myAttendance = attendance.filter((a) => a.employeeId === "emp-101" || a.employeeName === empName);

  const submitVisit = (e) => {
    e.preventDefault();
    if (!visitForm.clientName.trim()) return;
    dispatch(
      addFieldVisit({
        employeeId: "emp-101",
        employeeName: empName,
        team: user?.team || "Dhaka North",
        ...visitForm,
        address:
          visitForm.address.trim() ||
          (tracking.currentPosition
            ? `GPS ${tracking.currentPosition.lat.toFixed(4)}, ${tracking.currentPosition.lng.toFixed(4)}`
            : "Banani Field Zone, Dhaka"),
        coords: tracking.currentPosition || { lat: 23.7925, lng: 90.4078 },
      })
    );
    toast.success("Field visit logged");
    setVisitForm({ clientName: "", purpose: "", address: "", notes: "" });
  };

  return (
    <div className="space-y-5">
      <div className="animate-enter-1">
        <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#14221A]">
          Visits &amp; Attendance
        </h1>
        <p className="text-[15px] font-semibold text-[#4B6356] mt-0.5">
          Log client site visits or review your attendance history.
        </p>
      </div>

      {/* Compact Full-Rounded Mobile App Segmented Pill Tabs */}
      <div className="animate-enter-2 flex justify-center">
        <div className="inline-grid grid-cols-2 gap-1 rounded-full bg-white/95 p-1.5 border border-[#1B5139]/15 shadow-sm w-full max-w-[340px]">
          {[
            { id: "visits", label: "Field Visits", icon: Briefcase },
            { id: "attendance", label: "Attendance", icon: Clock },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`font-heading flex items-center justify-center gap-2 py-2 px-4 rounded-full text-sm font-bold transition-all cursor-pointer ${
                  active ? "ft-btn-gradient text-white shadow-xs" : "text-[#3D5749] hover:bg-[#EFF7F1]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2.3} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: FIELD VISITS */}
      {tab === "visits" && (
        <div className="space-y-4 animate-enter-3">
          {myVisits.length > 0 && (
            <div className="ft-card rounded-md p-2.5">
              <LiveMapCanvas
                visitMarkers={myVisits}
                userLocation={tracking.currentPosition}
                heightClass="h-[205px]"
                compact
              />
            </div>
          )}
          <form onSubmit={submitVisit} className="ft-stat-box rounded-md p-5 space-y-3.5">
            <h2 className="font-heading text-lg font-extrabold text-[#14221A]">
              Log Client Field Visit
            </h2>
            <div>
              <Label>Client / Site Name</Label>
              <Input
                value={visitForm.clientName}
                onChange={(e) => setVisitForm({ ...visitForm, clientName: e.target.value })}
                placeholder="e.g. Apex Retail Hub — Banani"
                className="font-semibold"
                required
              />
            </div>
            <div>
              <Label>Purpose</Label>
              <Input
                value={visitForm.purpose}
                onChange={(e) => setVisitForm({ ...visitForm, purpose: e.target.value })}
                placeholder="e.g. Inspection & Client Meeting"
                className="font-semibold"
                required
              />
            </div>
            <div>
              <Label>Location (Auto-uses GPS if empty)</Label>
              <Input
                value={visitForm.address}
                onChange={(e) => setVisitForm({ ...visitForm, address: e.target.value })}
                className="font-semibold"
                placeholder={
                  tracking.currentPosition
                    ? `GPS: ${tracking.currentPosition.lat.toFixed(4)}, ${tracking.currentPosition.lng.toFixed(4)}`
                    : "Road 11, Banani, Dhaka"
                }
              />
            </div>
            <div>
              <Label>Notes</Label>
              <Textarea
                value={visitForm.notes}
                onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                placeholder="Visit details..."
                className="font-medium"
              />
            </div>
            <Button type="submit" className="w-full font-heading font-bold">
              <MapPin className="h-4.5 w-4.5" />
              Save Field Visit
            </Button>
          </form>

          <div className="space-y-3">
            {myVisits.map((v) => (
              <div key={v.id} className="ft-card rounded-md overflow-hidden">
                <div
                  className={`h-1 w-full ${
                    v.status === "Completed"
                      ? "bg-gradient-to-r from-[#1B5139] via-[#2E8B3D] to-[#76D632]"
                      : "bg-gradient-to-r from-amber-500 to-orange-400"
                  }`}
                />
                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-lg font-extrabold text-[#14221A]">
                        {v.clientName}
                      </p>
                      <p className="text-sm font-bold text-[#1B5139]">{v.purpose}</p>
                    </div>
                    <Badge variant={v.status === "Completed" ? "success" : "warning"}>
                      {v.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-[#476053]">{v.notes}</p>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[#1B5139]/10 text-sm font-semibold text-[#476053]">
                    <span>In: {v.checkInTime}</span>
                    {v.status !== "Completed" && (
                      <button
                        type="button"
                        onClick={() => {
                          dispatch(completeFieldVisit(v.id));
                          toast.success("Visit completed");
                        }}
                        className="inline-flex items-center gap-1.5 font-bold text-[#1B5139] cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Complete Visit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE HISTORY */}
      {tab === "attendance" && (
        <div className="space-y-3 animate-enter-3">
          {myAttendance.map((att) => (
            <div key={att.id} className="ft-stat-box rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-heading text-lg font-extrabold text-[#14221A]">
                  {att.date}
                </span>
                <Badge variant={att.status === "Absent" ? "danger" : "success"}>
                  {att.status}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm text-center rounded-md bg-[#EAF5EC] p-3">
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Check In</p>
                  <p className="font-heading font-extrabold text-[#1B5139] mt-0.5">{att.checkIn}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Check Out</p>
                  <p className="font-heading font-extrabold text-[#14221A] mt-0.5">
                    {att.checkOut}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-[#4B6356]">Total</p>
                  <p className="font-heading font-extrabold text-[#14221A] mt-0.5">
                    {att.totalHours}
                  </p>
                </div>
              </div>
              <p className="text-sm font-semibold text-[#476053] flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#2E8B3D]" /> {att.location}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EmployeeUpdatesPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm font-semibold text-[#52675C]">Loading...</div>}>
      <EmployeeUpdatesInner />
    </Suspense>
  );
}
