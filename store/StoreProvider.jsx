"use client";

import React, { useEffect } from "react";
import { Provider, useSelector } from "react-redux";
import { toast } from "sonner";
import { store } from "./store";
import { hydrateAuth } from "./slices/authSlice";
import {
  endDutySession,
  setOnlineStatus,
  setQueuedOfflineCount,
  setSocketState,
} from "./slices/trackingSlice";
import {
  simulateLiveMovementTick,
  updateEmployeeLiveLocation,
  updateEmployeeTrackingStatus,
} from "./slices/appDataSlice";
import { getOfflineGpsQueueAsync } from "@/services/offlineQueue";
import { disconnectSocket, getSocketClient } from "@/services/socket";
import { stopBackgroundTracking } from "@/services/backgroundTracker";

function RuntimeBootstrap() {
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    store.dispatch(hydrateAuth());
    getOfflineGpsQueueAsync().then((items) => {
      store.dispatch(setQueuedOfflineCount(items.length));
    });

    const updateNet = () => {
      store.dispatch(setOnlineStatus(typeof navigator !== "undefined" ? navigator.onLine : true));
    };
    updateNet();
    window.addEventListener("online", updateNet);
    window.addEventListener("offline", updateNet);

    return () => {
      window.removeEventListener("online", updateNet);
      window.removeEventListener("offline", updateNet);
    };
  }, []);

  // Live Socket.IO connection bound to current JWT access token
  useEffect(() => {
    const socket = getSocketClient(token);
    let demoInterval = null;

    if (socket) {
      const onConnect = () => {
        store.dispatch(setSocketState({ connected: true, mode: "live" }));
      };
      const onDisconnect = () => {
        store.dispatch(setSocketState({ connected: false, mode: "live" }));
      };
      const onLocationBroadcast = (payload) => {
        store.dispatch(updateEmployeeLiveLocation(payload));
      };
      const onTrackingStatus = (payload) => {
        store.dispatch(updateEmployeeTrackingStatus(payload));
      };
      const onTrackingStop = async (payload) => {
        await stopBackgroundTracking();
        store.dispatch(endDutySession({ checkOutIso: new Date().toISOString() }));
        toast.info(payload?.message || "Duty tracking stopped by server.");
      };

      socket.on("connect", onConnect);
      socket.on("disconnect", onDisconnect);
      socket.on("employee:location_broadcast", onLocationBroadcast);
      socket.on("employee:tracking_status", onTrackingStatus);
      socket.on("tracking:stop", onTrackingStop);

      if (socket.connected) {
        onConnect();
      }

      return () => {
        socket.off("connect", onConnect);
        socket.off("disconnect", onDisconnect);
        socket.off("employee:location_broadcast", onLocationBroadcast);
        socket.off("employee:tracking_status", onTrackingStatus);
        socket.off("tracking:stop", onTrackingStop);
        disconnectSocket();
      };
    }

    // Demo fallback live telemetry stream when NEXT_PUBLIC_SOCKET_URL is not configured
    store.dispatch(setSocketState({ connected: true, mode: "demo" }));
    demoInterval = setInterval(() => {
      store.dispatch(simulateLiveMovementTick());
    }, 6000);

    return () => {
      if (demoInterval) clearInterval(demoInterval);
    };
  }, [token]);

  return null;
}

export function StoreProvider({ children }) {
  return (
    <Provider store={store}>
      <RuntimeBootstrap />
      {children}
    </Provider>
  );
}
