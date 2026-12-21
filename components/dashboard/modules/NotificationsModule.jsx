"use client";

import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { Bell, CheckCheck, MapPin, AlertTriangle, Briefcase } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/store/slices/appDataSlice";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function NotificationsModule({ role = "admin" }) {
  const dispatch = useDispatch();
  const { notifications } = useSelector((state) => state.appData);
  const scoped = notifications.filter((n) => n.roleScope?.includes(role));

  const iconForType = (type) => {
    if (type === "checkin") return MapPin;
    if (type === "visit") return Briefcase;
    if (type === "alert") return AlertTriangle;
    return Bell;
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
        <Button
          variant="secondary"
          onClick={() => {
            dispatch(markAllNotificationsRead());
            toast.success("All notifications marked as read");
          }}
        >
          <CheckCheck className="h-4.5 w-4.5" />
          Mark all read
        </Button>
      </div>

      <div className="space-y-3.5">
        {scoped.map((item) => {
          const Icon = iconForType(item.type);
          return (
            <Card
              key={item.id}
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
                  <p className="text-xs text-[#6F8578] mt-1.5">{item.time}</p>
                </div>
              </div>
              {!item.read && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => dispatch(markNotificationRead(item.id))}
                >
                  Mark read
                </Button>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
