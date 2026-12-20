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
      <div>
        <h1 className="text-2xl font-bold text-[#14221A]">Visits &amp; Attendance</h1>
        <p className="text-sm text-[#52675C] mt-0.5">
          Log client site visits or review your attendance history.
        </p>
      </div>

      {/* 2 Clean Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-md bg-white p-1.5 border border-[#1B5139]/12 shadow-xs">
        {[
          { id: "visits", label: "Field Visits", icon: Briefcase },
          { id: "attendance", label: "Attendance History", icon: Clock },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-md text-sm font-semibold transition-all cursor-pointer ${
                active ? "ft-btn-gradient text-white" : "text-[#4A6154] hover:bg-[#EFF7F1]"
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: FIELD VISITS */}
      {tab === "visits" && (
        <div className="space-y-4">
          <form onSubmit={submitVisit} className="ft-card rounded-md p-5 space-y-3.5">
            <h2 className="text-base font-bold text-[#14221A]">Log Client Field Visit</h2>
            <div>
              <Label>Client / Site Name</Label>
              <Input
                value={visitForm.clientName}
                onChange={(e) => setVisitForm({ ...visitForm, clientName: e.target.value })}
                placeholder="e.g. Apex Retail Hub — Banani"
                required
              />
            </div>
            <div>
              <Label>Purpose</Label>
              <Input
                value={visitForm.purpose}
                onChange={(e) => setVisitForm({ ...visitForm, purpose: e.target.value })}
                placeholder="e.g. Inspection & Client Meeting"
                required
              />
            </div>
            <div>
              <Label>Location (Auto-uses GPS if empty)</Label>
              <Input
                value={visitForm.address}
                onChange={(e) => setVisitForm({ ...visitForm, address: e.target.value })}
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
              />
            </div>
            <Button type="submit" className="w-full">
              <MapPin className="h-4.5 w-4.5" />
              Save Field Visit
            </Button>
          </form>

          <div className="space-y-3">
            {myVisits.map((v) => (
              <div key={v.id} className="ft-card rounded-md p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-bold text-[#14221A]">{v.clientName}</p>
                    <p className="text-sm font-medium text-[#1B5139]">{v.purpose}</p>
                  </div>
                  <Badge variant={v.status === "Completed" ? "success" : "warning"}>
                    {v.status}
                  </Badge>
                </div>
                <p className="text-sm text-[#52675C]">{v.notes}</p>
                <div className="flex items-center justify-between pt-2.5 border-t border-[#1B5139]/10 text-sm text-[#52675C]">
                  <span>In: {v.checkInTime}</span>
                  {v.status !== "Completed" && (
                    <button
                      type="button"
                      onClick={() => {
                        dispatch(completeFieldVisit(v.id));
                        toast.success("Visit completed");
                      }}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1B5139] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Complete Visit
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE HISTORY */}
      {tab === "attendance" && (
        <div className="space-y-3">
          {myAttendance.map((att) => (
            <div key={att.id} className="ft-card rounded-md p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-[#14221A]">{att.date}</span>
                <Badge variant={att.status === "Absent" ? "danger" : "success"}>
                  {att.status}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm text-center rounded-md bg-[#EEF6F0] p-3">
                <div>
                  <p className="text-xs text-[#52675C]">Check In</p>
                  <p className="font-bold text-[#1B5139] mt-0.5">{att.checkIn}</p>
                </div>
                <div>
                  <p className="text-xs text-[#52675C]">Check Out</p>
                  <p className="font-bold text-[#14221A] mt-0.5">{att.checkOut}</p>
                </div>
                <div>
                  <p className="text-xs text-[#52675C]">Total</p>
                  <p className="font-bold text-[#14221A] mt-0.5">{att.totalHours}</p>
                </div>
              </div>
              <p className="text-sm text-[#52675C] flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#2E8B3D]" /> {att.location} ({att.gpsAccuracy})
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
    <Suspense fallback={<div className="p-4 text-sm text-[#52675C]">Loading...</div>}>
      <EmployeeUpdatesInner />
    </Suspense>
  );
}
