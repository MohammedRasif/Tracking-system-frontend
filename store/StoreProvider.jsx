"use client";

import React, { useEffect } from "react";
import { Provider, useSelector } from "react-redux";
import { toast } from "sonner";
import { store } from "./store";
import { hydrateAuth, hydrateFromNativePreferences } from "./slices/authSlice";
import {
  endDutySession,
  setOnlineStatus,
  setQueuedOfflineCount,
  setSocketState,
} from "./slices/trackingSlice";
import {
  pushLiveNotification,
  updateEmployeeLiveLocation,
  updateEmployeeTrackingStatus,
} from "./slices/appDataSlice";
import { getOfflineGpsQueueAsync } from "@/services/offlineQueue";
import { getStoredAuthSession, isNativeCapacitorPlatform } from "@/services/platformAuth";
import { disconnectSocket, getSocketClient } from "@/services/socket";
import { stopBackgroundTracking } from "@/services/backgroundTracker";

function RuntimeBootstrap() {
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    store.dispatch(hydrateAuth());

    // On Capacitor Android/iOS, also hydrate persisted accessToken + refreshToken from Preferences
    if (isNativeCapacitorPlatform()) {
      getStoredAuthSession().then((session) => {
        if (session?.user && session?.token) {
          store.dispatch(hydrateFromNativePreferences(session));
        }
      });
    }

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

  // Strictly real Socket.IO connection to NEXT_PUBLIC_SOCKET_URL (NEVER auto-checks out on disconnect)
  useEffect(() => {
    if (!token || !process.env.NEXT_PUBLIC_SOCKET_URL) {
      store.dispatch(setSocketState({ connected: false, mode: "disconnected" }));
      disconnectSocket();
      return;
    }

    const socket = getSocketClient(token);
    if (!socket) return;

    const onConnect = () => {
      store.dispatch(setSocketState({ connected: true, mode: "live" }));
    };
    const onDisconnect = () => {
      // Strictly keep duty session & background GPS running even if socket disconnects
      store.dispatch(setSocketState({ connected: false, mode: "live" }));
    };
    const onLocationBroadcast = (payload) => {
      store.dispatch(updateEmployeeLiveLocation(payload));
    };
    const onTrackingStatus = (payload) => {
      store.dispatch(updateEmployeeTrackingStatus(payload));
    };
    const onNotificationNew = (payload) => {
      store.dispatch(pushLiveNotification(payload));
    };
    const onTrackingStop = async (payload) => {
      // Server explicitly commanded tracking stop (e.g. admin ended shift or check-out confirmed)
      await stopBackgroundTracking();
      store.dispatch(endDutySession({ checkOutIso: new Date().toISOString() }));
      toast.info(payload?.message || "Duty tracking stopped by server.");
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("employee:location_broadcast", onLocationBroadcast);
    socket.on("employee:tracking_status", onTrackingStatus);
    socket.on("notification:new", onNotificationNew);
    socket.on("tracking:stop", onTrackingStop);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("employee:location_broadcast", onLocationBroadcast);
      socket.off("employee:tracking_status", onTrackingStatus);
      socket.off("notification:new", onNotificationNew);
      socket.off("tracking:stop", onTrackingStop);
      disconnectSocket();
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
