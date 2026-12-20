"use client";

import React, { useEffect } from "react";
import { Provider } from "react-redux";
import { store } from "./store";
import { hydrateAuth } from "./slices/authSlice";
import { setOnlineStatus, setQueuedOfflineCount, setSocketState } from "./slices/trackingSlice";
import { simulateLiveMovementTick, updateEmployeeLiveLocation } from "./slices/appDataSlice";
import { getOfflineGpsQueue } from "@/services/offlineQueue";
import { getSocketClient, disconnectSocket } from "@/services/socket";

function RuntimeBootstrap() {
  useEffect(() => {
    store.dispatch(hydrateAuth());
    store.dispatch(setQueuedOfflineCount(getOfflineGpsQueue().length));

    const updateNet = () => {
      store.dispatch(setOnlineStatus(typeof navigator !== "undefined" ? navigator.onLine : true));
    };
    updateNet();
    window.addEventListener("online", updateNet);
    window.addEventListener("offline", updateNet);

    // Connect Socket.IO if NEXT_PUBLIC_SOCKET_URL is configured; otherwise run live demo stream
    const socket = getSocketClient(store.getState().auth.token);
    let demoInterval = null;

    if (socket) {
      socket.on("connect", () => {
        store.dispatch(setSocketState({ connected: true, mode: "live" }));
      });
      socket.on("disconnect", () => {
        store.dispatch(setSocketState({ connected: false, mode: "live" }));
      });
      socket.on("employee:location_broadcast", (payload) => {
        store.dispatch(updateEmployeeLiveLocation(payload));
      });
    } else {
      store.dispatch(setSocketState({ connected: true, mode: "demo" }));
      demoInterval = setInterval(() => {
        store.dispatch(simulateLiveMovementTick());
      }, 6000);
    }

    return () => {
      window.removeEventListener("online", updateNet);
      window.removeEventListener("offline", updateNet);
      if (demoInterval) clearInterval(demoInterval);
      disconnectSocket();
    };
  }, []);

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
