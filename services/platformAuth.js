"use client";

/**
 * Platform & Secure Token Storage Helpers
 * Supports Web (HttpOnly cookie refresh) AND Capacitor Android/iOS native builds
 * (x-client-platform: mobile + x-refresh-token persistence).
 */

const REFRESH_TOKEN_KEY = "fieldtrack_mobile_refresh_token_v1";

export function isNativeCapacitorPlatform() {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

export async function saveNativeRefreshToken(refreshToken) {
  if (typeof window === "undefined" || !refreshToken) return;
  try {
    const prefs = window.Capacitor?.Plugins?.Preferences;
    if (prefs && typeof prefs.set === "function") {
      await prefs.set({ key: REFRESH_TOKEN_KEY, value: refreshToken });
    }
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  } catch {
    // ignore storage restriction
  }
}

export async function getNativeRefreshToken() {
  if (typeof window === "undefined") return null;
  try {
    const prefs = window.Capacitor?.Plugins?.Preferences;
    if (prefs && typeof prefs.get === "function") {
      const res = await prefs.get({ key: REFRESH_TOKEN_KEY });
      if (res?.value) return res.value;
    }
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearNativeRefreshToken() {
  if (typeof window === "undefined") return;
  try {
    const prefs = window.Capacitor?.Plugins?.Preferences;
    if (prefs && typeof prefs.remove === "function") {
      await prefs.remove({ key: REFRESH_TOKEN_KEY });
    }
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function getSyncStoredRefreshToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}
