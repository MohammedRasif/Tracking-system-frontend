"use client";

import React, { useMemo } from "react";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import { Bell, CheckCheck, MapPin, AlertTriangle, Briefcase } from "lucide-react";
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadApiMutation,
  useMarkNotificationReadApiMutation,
} from "@/store/api/baseApi";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function NotificationsModule() {
  const liveNotifications = useSelector((state) => state.appData.liveNotifications);
  const { socketConnected } = useSelector((state) => state.tracking);
  const { data: notifRes, isLoading } = useGetNotificationsQuery(undefined, {
    pollingInterval: socketConnected ? 0 : 6000,
    skipPollingIfUnfocused: true,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });
  const [markRead] = useMarkNotificationReadApiMutation();
  const [markAllRead] = useMarkAllNotificationsReadApiMutation();

  const items = useMemo(() => {
    const apiList = notifRes?.data || (Array.isArray(notifRes) ? notifRes : []);
    return [...liveNotifications, ...(Array.isArray(apiList) ? apiList : [])];
  }, [liveNotifications, notifRes]);

  const iconForType = (type) => {
    if (type === "checkin") return MapPin;
    if (type === "visit") return Briefcase;
    if (type === "alert") return AlertTriangle;
    return Bell;
  };

  const handleMarkAll = async () => {
    try {
      await markAllRead().unwrap();
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update notifications");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#14221A]">
            Notifications
          </h1>
          <p className="text-[15px] text-[#52675C] mt-1">
            Live duty alerts, GPS check-ins, and field visit updates.
          </p>
        </div>
        <Button variant="secondary" onClick={handleMarkAll} disabled={items.length === 0}>
          <CheckCheck className="h-4.5 w-4.5" />
          Mark all read
        </Button>
      </div>

      <div className="space-y-3.5">
        {items.map((item, idx) => {
          const itemId = item.id || item._id || idx;
          const Icon = iconForType(item.type);
          return (
            <Card
              key={itemId}
              className={`p-5 flex items-start justify-between gap-4 border-l-4 ${
                item.type === "alert" ? "border-l-amber-500" : "border-l-[#1B5139]"
              } ${item.read ? "opacity-80" : ""}`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`h-11 w-11 rounded-md flex items-center justify-center shrink-0 ${
                    item.type === "alert"
                      ? "bg-gradient-to-br from-amber-500 to-orange-500 text-white"
                      : "bg-gradient-to-br from-[#1B5139] to-[#2E8B3D] text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <p className="text-base font-semibold text-[#14221A]">{item.title}</p>
                    {!item.read && <Badge variant="success">New</Badge>}
                  </div>
                  <p className="text-[15px] text-[#52675C] mt-1">{item.message}</p>
                  {item.time && <p className="text-xs text-[#6F8578] mt-1.5">{item.time}</p>}
                </div>
              </div>
              {!item.read && item.id && (
                <Button size="sm" variant="ghost" onClick={() => markRead(item.id)}>
                  Mark read
                </Button>
              )}
            </Card>
          );
        })}

        {!isLoading && items.length === 0 && (
          <Card className="p-10 text-center text-sm text-[#52675C]">
            No notifications yet.
          </Card>
        )}
      </div>
    </div>
  );
}
