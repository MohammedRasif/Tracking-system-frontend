"use client";

import React, { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { MapPin, Clock, CheckCircle2, Plus, Building2 } from "lucide-react";
import { addFieldVisit, completeFieldVisit } from "@/store/slices/appDataSlice";
import { Card } from "@/components/ui/card";
import { LiveMapCanvas } from "@/components/maps/LiveMapCanvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/input";

export function FieldVisitsModule({ role = "admin" }) {
  const dispatch = useDispatch();
  const { fieldVisits } = useSelector((state) => state.appData);
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    employeeName: "Rose Akter",
    clientName: "",
    purpose: "",
    address: "",
    notes: "",
  });

  const filtered = useMemo(() => {
    return fieldVisits.filter((v) => {
      if (role === "manager" && v.team !== "Dhaka North") return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      return true;
    });
  }, [fieldVisits, role, statusFilter]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.employeeName.trim()) return;
    dispatch(
      addFieldVisit({
        ...form,
        team: "Dhaka North",
        status: "In Progress",
      })
    );
    toast.success(`Logged field visit at ${form.clientName}`);
    setModalOpen(false);
    setForm({
      employeeName: "Rose Akter",
      clientName: "",
      purpose: "",
      address: "",
      notes: "",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
            Field Visits
          </h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            Client site check-ins, visit status, GPS address, and notes.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4.5 w-4.5" />
          Log Field Visit
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "In Progress", "Completed"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-4 py-2 rounded-md text-sm font-semibold cursor-pointer transition-all ${
              statusFilter === st
                ? "ft-btn-gradient text-white"
                : "bg-white text-[#3C5045] border border-[#1B5139]/15 hover:bg-[#EAF5EC]"
            }`}
          >
            {st === "all" ? "All Visits" : st}
          </button>
        ))}
      </div>

      {/* Real Interactive Field Visits Map */}
      <Card className="overflow-hidden">
        <div className="ft-panel-header px-5 py-3 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-[#14221A]">
              Field Visit Locations Map
            </h2>
            <p className="text-xs text-[#52675C]">
              Click any pin to view client details and check-in/out times
            </p>
          </div>
          <Badge variant="outline">{filtered.length} Sites</Badge>
        </div>
        <div className="p-4">
          <LiveMapCanvas visitMarkers={filtered} heightClass="h-[320px]" />
        </div>
      </Card>

      {/* Stylish Redesigned Visit Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((visit) => {
          const isCompleted = visit.status === "Completed";
          return (
            <div
              key={visit.id}
              className="ft-card rounded-md overflow-hidden flex flex-col justify-between"
            >
              <div
                className={`h-1 w-full ${
                  isCompleted
                    ? "bg-gradient-to-r from-[#1B5139] via-[#2E8B3D] to-[#76D632]"
                    : "bg-gradient-to-r from-amber-500 to-orange-400"
                }`}
              />

              <div className="p-5 space-y-4 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="h-12 w-12 rounded-md bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-heading text-lg font-bold text-[#14221A]">
                        {visit.clientName}
                      </h3>
                      <p className="text-sm text-[#52675C]">
                        {visit.employeeName} · {visit.team}
                      </p>
                    </div>
                  </div>
                  <Badge variant={isCompleted ? "success" : "warning"}>{visit.status}</Badge>
                </div>

                <div className="rounded-md bg-gradient-to-r from-[#EFF8F1] to-[#F8FCF9] border border-[#1B5139]/10 border-l-3 border-l-[#2E8B3D] px-3.5 py-2.5">
                  <p className="font-heading text-[15px] font-bold text-[#1B5139]">
                    {visit.purpose}
                  </p>
                  <p className="mt-1 text-sm text-[#4F6559] leading-relaxed">{visit.notes}</p>
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#F6FBF7] border-t border-[#1B5139]/10 space-y-2 text-sm text-[#2E4639]">
                <p className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#2E8B3D] shrink-0" />
                  <span className="truncate">{visit.address}</span>
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[#52675C]">
                    <Clock className="h-4 w-4" />
                    In: {visit.checkInTime} · Out: {visit.checkOutTime}
                  </span>
                  {!isCompleted && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        dispatch(completeFieldVisit(visit.id));
                        toast.success("Visit marked completed");
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Mark Completed
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Field Visit"
        description="Record a client site visit with location details."
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <Label>Employee Name</Label>
            <Input
              value={form.employeeName}
              onChange={(e) => setForm({ ...form, employeeName: e.target.value })}
              placeholder="e.g. Rose Akter"
              required
            />
          </div>
          <div>
            <Label>Client / Site Name</Label>
            <Input
              value={form.clientName}
              onChange={(e) => setForm({ ...form, clientName: e.target.value })}
              placeholder="e.g. Shwapno Flagship — Gulshan 2"
              required
            />
          </div>
          <div>
            <Label>Visit Purpose</Label>
            <Input
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              placeholder="e.g. POS Hardware Servicing"
              required
            />
          </div>
          <div>
            <Label>Site Address</Label>
            <Input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Road, Sector, Area"
              required
            />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Visit updates or customer remarks..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Visit</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
