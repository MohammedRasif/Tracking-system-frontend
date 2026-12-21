"use client";

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Save, Server, Radio, MapPin, ShieldCheck } from "lucide-react";
import { updateSettings } from "@/store/slices/appDataSlice";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function SettingsModule() {
  const dispatch = useDispatch();
  const settings = useSelector((state) => state.appData.settings);
  const [form, setForm] = useState(settings);

  const apiConfigured = Boolean(process.env.NEXT_PUBLIC_API_BASE_URL);
  const socketConfigured = Boolean(process.env.NEXT_PUBLIC_SOCKET_URL);
  const mapsConfigured = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY);

  const handleSave = (e) => {
    e.preventDefault();
    dispatch(updateSettings(form));
    toast.success("Settings saved");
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
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div>
                <Label>Timezone</Label>
                <Input
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Shift Start</Label>
                <Input
                  type="time"
                  value={form.workStartTime}
                  onChange={(e) => setForm({ ...form, workStartTime: e.target.value })}
                />
              </div>
              <div>
                <Label>Shift End</Label>
                <Input
                  type="time"
                  value={form.workEndTime}
                  onChange={(e) => setForm({ ...form, workEndTime: e.target.value })}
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
                  onChange={(e) => setForm({ ...form, gpsIntervalSeconds: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Max Accuracy (m)</Label>
                <Input
                  type="number"
                  min={10}
                  max={500}
                  value={form.minAccuracyMeters}
                  onChange={(e) => setForm({ ...form, minAccuracyMeters: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Geofence (m)</Label>
                <Input
                  type="number"
                  min={50}
                  max={2000}
                  value={form.geofenceRadiusMeters}
                  onChange={(e) =>
                    setForm({ ...form, geofenceRadiusMeters: Number(e.target.value) })
                  }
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
                  onCheckedChange={(v) => setForm({ ...form, requireGpsForCheckIn: v })}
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
                  onCheckedChange={(v) => setForm({ ...form, offlineQueueEnabled: v })}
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
                  onCheckedChange={(v) => setForm({ ...form, notifyManagerOnLateCheckIn: v })}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button type="submit">
                <Save className="h-4.5 w-4.5" />
                Save Changes
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5 overflow-hidden">
          <CardHeader className="ft-panel-header">
            <CardTitle>Backend &amp; Map Integrations</CardTitle>
            <CardDescription>
              Set variables in <code>.env.local</code> to connect your Express.js server.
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
                name: "Google Maps JavaScript API",
                env: "NEXT_PUBLIC_GOOGLE_MAPS_API_KEY",
                connected: mapsConfigured,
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
                  <Badge variant={item.connected ? "success" : "secondary"}>
                    {item.connected ? "Connected" : "Demo"}
                  </Badge>
                </div>
              );
            })}

            <div className="p-4 rounded-md bg-gradient-to-r from-[#E6F4E9] to-[#EFF8F1] text-[#1B5139] flex items-start gap-2.5 text-sm">
              <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Web PWAs use <code>navigator.geolocation.watchPosition</code> while active; browser
                apps pause GPS when completely closed.
              </p>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
