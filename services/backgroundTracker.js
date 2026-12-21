"use client";

import { registerPlugin } from "@capacitor/core";
import {
  getStoredAccessToken,
  getStoredRefreshToken,
  isNativeCapacitorPlatform,
  saveAuthSession,
} from "./platformAuth";
import {
  enqueueOfflineGpsPoint,
  flushOfflineGpsQueue,
  getOfflineGpsQueueAsync,
} from "./offlineQueue";
import { emitLocationUpdate } from "./socket";

const BackgroundGeolocation = registerPlugin("BackgroundGeolocation");

/**
 * Persistent Background GPS Tracking Service (Capacitor Android Foreground Service + Web Fallback)
 * - Runs Android Foreground Service ("FieldTrack On Duty — Tracking until Check-Out")
 *   so GPS keeps pinging POST /locations/ping even when app is closed or screen is locked.
 * - Handles expired 15-minute access tokens INSIDE the background tracker via POST /auth/refresh
 *   using header "x-refresh-token" + "x-client-platform: mobile" (native) or credentials cookie (web).
 * - Queues offline points locally and auto-flushes chronologically via POST /locations/batch-sync.
 * - Stops ONLY on confirmed Check-Out, HTTP 409 (trackingActive: false), or Socket "tracking:stop".
 */

let webWatchId = null;
let webIntervalTimer = null;
let nativeWatcherId = null;
let activeIntervalSeconds = 30;
let activeMode = null;
let lastEmittedMs = 0;
let refreshInFlightPromise = null;

let activeCallbacks = {
  onLocation: null,
  onPingSuccess: null,
  onOfflineQueued: null,
  onQueueSynced: null,
  onTokensRefreshed: null,
  onStoppedByServer: null,
  onError: null,
};

function resolveApiBaseUrl() {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (raw.endsWith("/api/v1") || raw.includes("/api/")) return raw;
  return `${raw}/api/v1`;
}

async function readBatteryPercent() {
  if (typeof navigator === "undefined" || typeof navigator.getBattery !== "function") {
    return null;
  }
  try {
    const battery = await navigator.getBattery();
    if (battery && typeof battery.level === "number") {
      return Math.round(battery.level * 100);
    }
  } catch {
    // Battery API unavailable
  }
  return null;
}

/**
 * Refreshes an expired 15m access token directly inside the background tracker
 * using POST /auth/refresh (x-refresh-token + x-client-platform: mobile on Capacitor).
 */
export async function refreshAccessTokenInBackground() {
  if (refreshInFlightPromise) return refreshInFlightPromise;

  refreshInFlightPromise = (async () => {
    const apiBase = resolveApiBaseUrl();
    if (!apiBase) return null;

    const isNative = isNativeCapacitorPlatform();
    const refreshToken = await getStoredRefreshToken();

    const headers = { "Content-Type": "application/json" };
    if (isNative) {
      headers["x-client-platform"] = "mobile";
      if (refreshToken) {
        headers["x-refresh-token"] = refreshToken;
      }
    } else if (refreshToken) {
      headers["x-refresh-token"] = refreshToken;
    }

    try {
      const response = await fetch(`${apiBase}/auth/refresh`, {
        method: "POST",
        headers,
        credentials: "include",
      });

      if (!response.ok) return null;
      const data = await response.json().catch(() => ({}));
      const newAccessToken = data?.accessToken || data?.token || data?.data?.accessToken || null;
      const rotatedRefreshToken = data?.refreshToken || data?.data?.refreshToken || refreshToken;

      if (newAccessToken) {
        await saveAuthSession({
          accessToken: newAccessToken,
          refreshToken: rotatedRefreshToken || undefined,
        });
        activeCallbacks.onTokensRefreshed?.({
          token: newAccessToken,
          refreshToken: rotatedRefreshToken,
        });
        return newAccessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshInFlightPromise = null;
    }
  })();

  return refreshInFlightPromise;
}

async function authenticatedBackgroundPost(path, body) {
  const apiBase = resolveApiBaseUrl();
  if (!apiBase) {
    throw new Error("Backend API URL is not configured.");
  }

  const isNative = isNativeCapacitorPlatform();

  const doFetch = async (token) => {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (isNative) headers["x-client-platform"] = "mobile";

    return fetch(`${apiBase}${path}`, {
      method: "POST",
      headers,
      credentials: "include",
      body: JSON.stringify(body),
    });
  };

  let accessToken = await getStoredAccessToken();
  let response = await doFetch(accessToken);

  if (response.status === 401) {
    const refreshedToken = await refreshAccessTokenInBackground();
    if (refreshedToken) {
      response = await doFetch(refreshedToken);
    }
  }

  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

/**
 * Flush queued offline GPS points chronologically via POST /locations/batch-sync.
 */
export async function flushBackgroundOfflineQueue() {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const pending = await getOfflineGpsQueueAsync();
    return { synced: 0, remaining: pending.length };
  }

  const result = await flushOfflineGpsQueue(async (chronologicalPoints) => {
    const res = await authenticatedBackgroundPost("/locations/batch-sync", {
      points: chronologicalPoints,
    });
    if (res.status === 409 && res.data?.trackingActive === false) {
      await stopBackgroundTracking();
      activeCallbacks.onStoppedByServer?.(res.data);
      return;
    }
    if (!res.ok) {
      throw new Error(res.data?.message || `Batch sync failed (${res.status})`);
    }
  });

  if (result.synced > 0) {
    activeCallbacks.onQueueSynced?.(result);
  }
  return result;
}

/**
 * Sends a single GPS point via POST /locations/ping (with auto-refresh on 401,
 * Socket.IO broadcast when connected, offline queueing on failure, and stop on HTTP 409).
 */
export async function transmitBackgroundLocationPoint(point) {
  const pingPayload = {
    lat: point.lat,
    lng: point.lng,
    accuracy: point.accuracy ?? null,
    speed: point.speed ?? 0,
    batteryLevel: point.batteryLevel ?? null,
    isBackground: Boolean(point.isBackground),
    timestamp: point.timestamp || new Date().toISOString(),
  };

  activeCallbacks.onLocation?.(pingPayload);

  if (typeof navigator !== "undefined" && !navigator.onLine) {
    const nextQueue = await enqueueOfflineGpsPoint(pingPayload);
    activeCallbacks.onOfflineQueued?.(nextQueue.length);
    return { status: "queued_offline", queueLength: nextQueue.length };
  }

  emitLocationUpdate(pingPayload);

  try {
    const res = await authenticatedBackgroundPost("/locations/ping", pingPayload);

    if (res.status === 409 && res.data?.trackingActive === false) {
      await stopBackgroundTracking();
      activeCallbacks.onStoppedByServer?.(res.data);
      return { status: "stopped_by_server" };
    }

    if (!res.ok) {
      const nextQueue = await enqueueOfflineGpsPoint(pingPayload);
      activeCallbacks.onOfflineQueued?.(nextQueue.length);
      return { status: "queued_offline", queueLength: nextQueue.length };
    }

    activeCallbacks.onPingSuccess?.(pingPayload, res.data);

    // Opportunistically flush any previously queued offline points right after a successful ping
    const pending = await getOfflineGpsQueueAsync();
    if (pending.length > 0) {
      await flushBackgroundOfflineQueue();
    }

    return { status: "sent", data: res.data };
  } catch {
    const nextQueue = await enqueueOfflineGpsPoint(pingPayload);
    activeCallbacks.onOfflineQueued?.(nextQueue.length);
    return { status: "queued_offline", queueLength: nextQueue.length };
  }
}

export async function getCurrentOneShotPosition() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported on this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const batteryLevel = await readBatteryPercent();
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy || 15),
          speed:
            pos.coords.speed && pos.coords.speed > 0
              ? Number((pos.coords.speed * 3.6).toFixed(1))
              : 0,
          batteryLevel,
          isBackground: false,
          timestamp: new Date(pos.timestamp || Date.now()).toISOString(),
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  });
}

export function isBackgroundTrackingActive() {
  return nativeWatcherId !== null || webWatchId !== null;
}

export function updateBackgroundTrackerCallbacks(callbacks = {}) {
  activeCallbacks = {
    ...activeCallbacks,
    ...callbacks,
  };
}

export async function openNativeLocationSettings() {
  if (isNativeCapacitorPlatform() && typeof BackgroundGeolocation?.openSettings === "function") {
    try {
      await BackgroundGeolocation.openSettings();
    } catch {
      // ignore
    }
  }
}

/**
 * Starts persistent GPS tracking (Native Android Foreground Service on Capacitor APK,
 * or Browser Geolocation API on Web). Idempotent if already running at the same interval.
 */
export async function startBackgroundTracking({
  intervalSeconds = 30,
  onLocation,
  onPingSuccess,
  onOfflineQueued,
  onQueueSynced,
  onTokensRefreshed,
  onStoppedByServer,
  onError,
} = {}) {
  const normalizedInterval = Math.max(5, Number(intervalSeconds) || 30);

  updateBackgroundTrackerCallbacks({
    onLocation,
    onPingSuccess,
    onOfflineQueued,
    onQueueSynced,
    onTokensRefreshed,
    onStoppedByServer,
    onError,
  });

  // Do not restart an already active watcher unnecessarily (prevents foreground notification flicker)
  if (isBackgroundTrackingActive() && activeIntervalSeconds === normalizedInterval) {
    return {
      mode: activeMode || (nativeWatcherId ? "capacitor_background" : "web_geolocation"),
      watcherId: nativeWatcherId || webWatchId,
    };
  }

  await stopBackgroundTracking();
  activeIntervalSeconds = normalizedInterval;
  lastEmittedMs = 0;
  const minIntervalMs = normalizedInterval * 1000;

  // 1. Native Android/iOS Capacitor Background Geolocation Foreground Service
  if (isNativeCapacitorPlatform() && typeof BackgroundGeolocation?.addWatcher === "function") {
    try {
      nativeWatcherId = await BackgroundGeolocation.addWatcher(
        {
          backgroundTitle: "FieldTrack On Duty — Tracking until Check-Out",
          backgroundMessage:
            "FieldTrack On Duty — Tracking until Check-Out. Open app to manually check out.",
          requestPermissions: true,
          stale: false,
          distanceFilter: 10,
        },
        async (location, error) => {
          if (error) {
            if (error.code === "NOT_AUTHORIZED") {
              activeCallbacks.onError?.({
                code: 1,
                message:
                  "Location permission denied. Enable 'Allow all the time' location access in Android Settings.",
              });
            } else {
              activeCallbacks.onError?.({
                code: 2,
                message: error.message || "Native background GPS error.",
              });
            }
            return;
          }
          if (!location) return;
          const nowMs = Date.now();
          if (lastEmittedMs && nowMs - lastEmittedMs < minIntervalMs * 0.8) return;
          lastEmittedMs = nowMs;

          const batteryLevel = await readBatteryPercent();
          const point = {
            lat: Number(location.latitude.toFixed(6)),
            lng: Number(location.longitude.toFixed(6)),
            accuracy: Math.round(location.accuracy || 12),
            speed:
              location.speed && location.speed > 0
                ? Number((location.speed * 3.6).toFixed(1))
                : 0,
            batteryLevel,
            isBackground:
              typeof document !== "undefined" ? document.visibilityState === "hidden" : true,
            timestamp: new Date(location.time || nowMs).toISOString(),
          };

          await transmitBackgroundLocationPoint(point);
        }
      );
      activeMode = "capacitor_background";
      return { mode: activeMode, watcherId: nativeWatcherId };
    } catch (err) {
      activeCallbacks.onError?.(err);
      // Fall through to web geolocation if native watcher fails
    }
  }

  // 2. Web / PWA Browser Geolocation Fallback
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    activeCallbacks.onError?.({
      code: 0,
      message: "Geolocation is not supported on this device browser.",
    });
    activeMode = "unsupported";
    return { mode: "unsupported" };
  }

  let latestCoord = null;

  const processWebPosition = async (pos) => {
    const nowMs = Date.now();
    const batteryLevel = await readBatteryPercent();
    const point = {
      lat: Number(pos.coords.latitude.toFixed(6)),
      lng: Number(pos.coords.longitude.toFixed(6)),
      accuracy: Math.round(pos.coords.accuracy || 15),
      speed:
        pos.coords.speed && pos.coords.speed > 0
          ? Number((pos.coords.speed * 3.6).toFixed(1))
          : 0,
      batteryLevel,
      isBackground:
        typeof document !== "undefined" ? document.visibilityState === "hidden" : false,
      timestamp: new Date(pos.timestamp || nowMs).toISOString(),
    };
    lastEmittedMs = nowMs;
    await transmitBackgroundLocationPoint(point);
  };

  webWatchId = navigator.geolocation.watchPosition(
    (position) => {
      latestCoord = position;
      const nowMs = Date.now();
      if (!lastEmittedMs || nowMs - lastEmittedMs >= minIntervalMs) {
        processWebPosition(position);
      }
    },
    (err) => {
      activeCallbacks.onError?.(err);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
    }
  );

  webIntervalTimer = setInterval(() => {
    if (latestCoord && Date.now() - lastEmittedMs >= minIntervalMs) {
      processWebPosition(latestCoord);
    }
  }, Math.min(minIntervalMs, 15000));

  activeMode = "web_geolocation";
  return { mode: activeMode, watcherId: webWatchId };
}

/**
 * Stops tracking cleanly.
 * MUST ONLY be called on:
 *   1. Confirmed manual Check-Out
 *   2. HTTP 409 (trackingActive: false)
 *   3. Socket.IO "tracking:stop"
 *   4. GET /attendance/active-session confirming trackingActive === false
 */
export async function stopBackgroundTracking() {
  if (webWatchId !== null && typeof navigator !== "undefined" && navigator.geolocation) {
    navigator.geolocation.clearWatch(webWatchId);
    webWatchId = null;
  }
  if (webIntervalTimer !== null) {
    clearInterval(webIntervalTimer);
    webIntervalTimer = null;
  }
  if (nativeWatcherId !== null) {
    const idToRemove = nativeWatcherId;
    nativeWatcherId = null;
    try {
      await BackgroundGeolocation.removeWatcher({ id: idToRemove });
    } catch {
      // ignore native cleanup error
    }
  }
  activeMode = null;
  lastEmittedMs = 0;
}
