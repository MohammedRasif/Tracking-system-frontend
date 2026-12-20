"use client";

import { io } from "socket.io-client";

let socketInstance = null;

/**
 * Socket.IO Client Wrapper
 * Connects to NEXT_PUBLIC_SOCKET_URL when configured; otherwise gracefully runs in local demo stream mode.
 */
export function getSocketClient(token) {
  const url = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (!url) return null;

  if (!socketInstance) {
    socketInstance = io(url, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      auth: token ? { token } : undefined,
    });
  }
  return socketInstance;
}

export function emitLocationUpdate(payload) {
  if (socketInstance && socketInstance.connected) {
    socketInstance.emit("employee:location_update", payload);
    return true;
  }
  return false;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
