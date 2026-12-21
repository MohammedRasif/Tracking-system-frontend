"use client";

import { io } from "socket.io-client";

let socketInstance = null;
let currentSocketToken = null;

/**
 * Socket.IO Client Wrapper
 * Connects to NEXT_PUBLIC_SOCKET_URL with JWT auth handshake and websocket transport:
 * io(NEXT_PUBLIC_SOCKET_URL, { auth: { token: accessToken }, transports: ["websocket"] })
 */
export function getSocketClient(token) {
  const url = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (!url) return null;

  if (socketInstance && currentSocketToken !== token) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  if (!socketInstance) {
    currentSocketToken = token || null;
    socketInstance = io(url, {
      auth: token ? { token } : undefined,
      transports: ["websocket"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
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
    currentSocketToken = null;
  }
}
