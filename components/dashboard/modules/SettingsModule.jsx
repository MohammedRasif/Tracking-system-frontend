"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Save, Server, Radio, MapPin, ShieldCheck, Loader2 } from "lucide-react";
import { useGetSettingsQuery, useUpdateSettingsApiMutation } from "@/store/api/baseApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const EMPTY_SETTINGS = {
  companyName: "",
  timezone: "Asia/Dhaka",
  workStartTime: "09:00",
  workEndTime: "18:00",
  gpsIntervalSeconds: 30,
  minAccuracyMeters: 50,
  geofenceRadiusMeters: 250,
  offlineQueueEnabled: true,
  requireGpsForCheckIn: true,
  notifyManagerOnLateCheckIn: true,
};

export function SettingsModule() {
  const { data: settingsRes } = useGetSettingsQuery();
  const [updateSettingsApi, { isLoading: isSaving }] = useUpdateSettingsApiMutation();
  const [edits, setEdits] = useState({});

  const form = useMemo(() => {
    const incoming = settingsRes?.settings || settingsRes?.data || settingsRes;
    const serverValues =
      incoming && typeof incoming === "object" && !Array.isArray(incoming) ? incoming : {};
    return { ...EMPTY_SETTINGS, ...serverValues, ...edits };
  }, [settingsRes, edits]);

  const updateField = (key, value) => {
    setEdits((prev) => ({ ...prev, [key]: value }));
  };

  const apiConfigured = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);
  const socketConfigured = Boolean(process.env.NEXT_PUBLIC_SOCKET_URL);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await updateSettingsApi(form).unwrap();
      setEdits({});
      toast.success("Settings saved to database");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save settings");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
          Settings
        </h1>
        <p className="text-[15px] text-[#52675C] mt-1">
          Configure tracking intervals, shift rules, and backend connections.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader className="ft-panel-header">
            <CardTitle>Company &amp; Tracking Rules</CardTitle>
            <CardDescription>Applied across attendance check-in and live GPS</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Company Name</Label>
                <Input
                  value={form.companyName}
                  onChange={(e) => updateField("companyName", e.target.value)}
                  placeholder="Enter company name"
                />
              </div>
              <div>
                <Label>Timezone</Label>
                <Input
                  value={form.timezone}
                  onChange={(e) => updateField("timezone", e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Shift Start</Label>
                <Input
                  type="time"
                  value={form.workStartTime}
                  onChange={(e) => updateField("workStartTime", e.target.value)}
                />
              </div>
              <div>
                <Label>Shift End</Label>
                <Input
                  type="time"
                  value={form.workEndTime}
                  onChange={(e) => updateField("workEndTime", e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>GPS Interval (sec)</Label>
                <Input
                  type="number"
                  min={5}
                  max={120}
                  value={form.gpsIntervalSeconds}
                  onChange={(e) => updateField("gpsIntervalSeconds", Number(e.target.value))}
                />
              </div>
              <div>
                <Label>Max Accuracy (m)</Label>
                <Input
                  type="number"
                  min={10}
                  max={500}
                  value={form.minAccuracyMeters}
                  onChange={(e) => updateField("minAccuracyMeters", Number(e.target.value))}
                />
              </div>
              <div>
                <Label>Geofence (m)</Label>
                <Input
                  type="number"
                  min={50}
                  max={2000}
                  value={form.geofenceRadiusMeters}
                  onChange={(e) => updateField("geofenceRadiusMeters", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="pt-3 space-y-4 border-t border-[#1B5139]/10">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold text-[#14221A]">
                    Require GPS Lock on Check-in
                  </p>
                  <p className="text-sm text-[#52675C]">
                    Verify coordinates before starting a shift.
                  </p>
                </div>
                <Switch
                  checked={form.requireGpsForCheckIn}
                  onCheckedChange={(v) => updateField("requireGpsForCheckIn", v)}
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold text-[#14221A]">
                    Offline GPS Queue Sync
                  </p>
                  <p className="text-sm text-[#52675C]">
                    Store points locally during network drops and sync when back online.
                  </p>
                </div>
                <Switch
                  checked={form.offlineQueueEnabled}
                  onCheckedChange={(v) => updateField("offlineQueueEnabled", v)}
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px] font-semibold text-[#14221A]">
                    Late Check-in Alerts
                  </p>
                  <p className="text-sm text-[#52675C]">
                    Notify managers when employees check in late.
                  </p>
                </div>
                <Switch
                  checked={form.notifyManagerOnLateCheckIn}
                  onCheckedChange={(v) => updateField("notifyManagerOnLateCheckIn", v)}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <Save className="h-4.5 w-4.5" />
                )}
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 overflow-hidden">
          <CardHeader className="ft-panel-header">
            <CardTitle>Backend &amp; Map Connections</CardTitle>
            <CardDescription>
              Environment status for your Express.js server and Socket.IO stream.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5 text-sm">
            {[
              {
                name: "Express REST API (RTK Query)",
                env: "NEXT_PUBLIC_API_BASE_URL",
                connected: apiConfigured,
                icon: Server,
              },
              {
                name: "Socket.IO Real-Time Server",
                env: "NEXT_PUBLIC_SOCKET_URL",
                connected: socketConfigured,
                icon: Radio,
              },
              {
                name: "Leaflet Street & Satellite Map",
                env: "100% Free — CartoDB / OpenStreetMap / Esri",
                connected: true,
                icon: MapPin,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.env}
                  className="p-4 rounded-md bg-gradient-to-r from-[#F4FAF5] to-white border border-[#1B5139]/12 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className="h-5 w-5 text-[#1B5139] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#14221A]">{item.name}</p>
                      <code className="text-xs text-[#52675C] break-all">{item.env}</code>
                    </div>
                  </div>
                  <Badge variant={item.connected ? "success" : "danger"}>
                    {item.connected ? "Configured" : "Missing Env"}
                  </Badge>
                </div>
              );
            })}

            <div className="p-4 rounded-md bg-gradient-to-r from-[#E6F4E9] to-[#EFF8F1] text-[#1B5139] flex items-start gap-2.5 text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Web PWAs track via browser Geolocation while active; Capacitor Android APKs use
                Foreground Service background tracking until Check-Out.
              </p>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
