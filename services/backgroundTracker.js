"use client";

import { isNativeCapacitorPlatform } from "./platformAuth";

/**
 * Unified GPS Background Tracking Service
 * - Exposes a clean interface: startBackgroundTracking() / stopBackgroundTracking()
 * - Web / PWA: Uses browser navigator.geolocation.watchPosition + interval throttling
 * - Native Android APK (Capacitor): Automatically plugs into
 *   @capacitor-community/background-geolocation Android Foreground Service
 *   so tracking continues even after minimizing/exiting until Check-Out.
 */

let webWatchId = null;
let webIntervalTimer = null;
let nativeWatcherId = null;
let lastEmittedMs = 0;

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
    // Battery API unavailable on this browser
  }
  return null;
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
          speed: pos.coords.speed && pos.coords.speed > 0 ? Number((pos.coords.speed * 3.6).toFixed(1)) : 0,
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

/**
 * Starts continuous GPS tracking (Native Capacitor Foreground Service on APK, or Browser Geolocation on Web).
 * @param {object} options
 * @param {number} options.intervalSeconds - Minimum interval between transmitted pings (default 30s)
 * @param {function} options.onLocation - Callback receiving { lat, lng, accuracy, speed, batteryLevel, isBackground, timestamp }
 * @param {function} options.onError - Callback receiving Geolocation error
 */
export async function startBackgroundTracking({
  intervalSeconds = 30,
  onLocation,
  onError,
} = {}) {
  await stopBackgroundTracking();
  lastEmittedMs = 0;
  const minIntervalMs = Math.max(5, Number(intervalSeconds) || 30) * 1000;

  // 1. Native Android/iOS Capacitor Background Geolocation Foreground Service
  const nativePlugin =
    typeof window !== "undefined" ? window.Capacitor?.Plugins?.BackgroundGeolocation : null;

  if (isNativeCapacitorPlatform() && nativePlugin && typeof nativePlugin.addWatcher === "function") {
    try {
      nativeWatcherId = await nativePlugin.addWatcher(
        {
          backgroundTitle: "FieldTrack Duty Active",
          backgroundMessage: "Sharing live GPS location until Check-Out.",
          requestPermissions: true,
          stale: false,
          distanceFilter: 10,
        },
        async (location, error) => {
          if (error) {
            if (error.code === "NOT_AUTHORIZED") {
              onError?.({
                code: 1,
                message: "Location permission denied. Please enable Always/While-in-use location in Android Settings.",
              });
            } else {
              onError?.({ code: 2, message: error.message || "Native GPS error." });
            }
            return;
          }
          if (!location) return;
          const nowMs = Date.now();
          if (lastEmittedMs && nowMs - lastEmittedMs < minIntervalMs * 0.8) return;
          lastEmittedMs = nowMs;

          const batteryLevel = await readBatteryPercent();
          onLocation?.({
            lat: Number(location.latitude.toFixed(6)),
            lng: Number(location.longitude.toFixed(6)),
            accuracy: Math.round(location.accuracy || 12),
            speed: location.speed && location.speed > 0 ? Number((location.speed * 3.6).toFixed(1)) : 0,
            batteryLevel,
            isBackground: typeof document !== "undefined" ? document.visibilityState === "hidden" : true,
            timestamp: new Date(location.time || nowMs).toISOString(),
          });
        }
      );
      return { mode: "capacitor_background", watcherId: nativeWatcherId };
    } catch (err) {
      onError?.(err);
      // fall through to browser geolocation if plugin fails
    }
  }

  // 2. Web / PWA Browser Geolocation API
  if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
    onError?.({ code: 0, message: "Geolocation is not supported on this device browser." });
    return { mode: "unsupported" };
  }

  let latestCoord = null;

  const emitPoint = async (pos) => {
    const nowMs = Date.now();
    const batteryLevel = await readBatteryPercent();
    const point = {
      lat: Number(pos.coords.latitude.toFixed(6)),
      lng: Number(pos.coords.longitude.toFixed(6)),
      accuracy: Math.round(pos.coords.accuracy || 15),
      speed: pos.coords.speed && pos.coords.speed > 0 ? Number((pos.coords.speed * 3.6).toFixed(1)) : 0,
      batteryLevel,
      isBackground: typeof document !== "undefined" ? document.visibilityState === "hidden" : false,
      timestamp: new Date(pos.timestamp || nowMs).toISOString(),
    };
    lastEmittedMs = nowMs;
    onLocation?.(point);
  };

  webWatchId = navigator.geolocation.watchPosition(
    (position) => {
      latestCoord = position;
      const nowMs = Date.now();
      if (!lastEmittedMs || nowMs - lastEmittedMs >= minIntervalMs) {
        emitPoint(position);
      }
    },
    (err) => {
      onError?.(err);
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 5000,
    }
  );

  // Heartbeat timer ensures regular pings at intervalSeconds even when stationary
  webIntervalTimer = setInterval(() => {
    if (latestCoord && Date.now() - lastEmittedMs >= minIntervalMs) {
      emitPoint(latestCoord);
    }
  }, Math.min(minIntervalMs, 15000));

  return { mode: "web_geolocation", watcherId: webWatchId };
}

export async function stopBackgroundTracking() {
  if (webWatchId !== null && typeof navigator !== "undefined" && navigator.geolocation) {
    navigator.geolocation.clearWatch(webWatchId);
    webWatchId = null;
  }
  if (webIntervalTimer !== null) {
    clearInterval(webIntervalTimer);
    webIntervalTimer = null;
  }
  if (nativeWatcherId !== null && typeof window !== "undefined") {
    const nativePlugin = window.Capacitor?.Plugins?.BackgroundGeolocation;
    if (nativePlugin && typeof nativePlugin.removeWatcher === "function") {
      try {
        await nativePlugin.removeWatcher({ id: nativeWatcherId });
      } catch {
        // ignore cleanup error
      }
    }
    nativeWatcherId = null;
  }
  lastEmittedMs = 0;
}
