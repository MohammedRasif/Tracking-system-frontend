"use client";

import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";

/**
 * Platform & Secure Token Storage Helpers
 * Supports Web (HttpOnly cookie refresh + localStorage) AND Capacitor Android/iOS native builds
 * (x-client-platform: mobile + @capacitor/preferences persistence for BOTH accessToken & refreshToken).
 */

const ACCESS_TOKEN_KEY = "fieldtrack_access_token_v1";
const REFRESH_TOKEN_KEY = "fieldtrack_mobile_refresh_token_v1";
const AUTH_USER_KEY = "fieldtrack_auth_user_v1";

export function isNativeCapacitorPlatform() {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(Capacitor && typeof Capacitor.isNativePlatform === "function" && Capacitor.isNativePlatform());
  } catch {
    return false;
  }
}

async function prefSet(key, value) {
  if (typeof window === "undefined" || value === null || value === undefined) return;
  try {
    if (isNativeCapacitorPlatform()) {
      await Preferences.set({ key, value: String(value) });
    }
  } catch {
    // ignore native plugin fallback
  }
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // ignore storage quota error
  }
}

async function prefGet(key) {
  if (typeof window === "undefined") return null;
  try {
    if (isNativeCapacitorPlatform()) {
      const res = await Preferences.get({ key });
      if (res?.value) return res.value;
    }
  } catch {
    // fallback to localStorage
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function prefRemove(key) {
  if (typeof window === "undefined") return;
  try {
    if (isNativeCapacitorPlatform()) {
      await Preferences.remove({ key });
    }
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

export async function saveAuthSession({ accessToken, refreshToken, user } = {}) {
  if (accessToken) {
    await prefSet(ACCESS_TOKEN_KEY, accessToken);
  }
  if (refreshToken) {
    await prefSet(REFRESH_TOKEN_KEY, refreshToken);
  }
  if (user) {
    await prefSet(
      AUTH_USER_KEY,
      JSON.stringify({
        user,
        token: accessToken || getSyncStoredAccessToken(),
        refreshToken: refreshToken || getSyncStoredRefreshToken(),
      })
    );
  }
}

export async function getStoredAccessToken() {
  const direct = await prefGet(ACCESS_TOKEN_KEY);
  if (direct) return direct;
  const sessionRaw = await prefGet(AUTH_USER_KEY);
  if (sessionRaw) {
    try {
      const parsed = JSON.parse(sessionRaw);
      if (parsed?.token) return parsed.token;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function getStoredRefreshToken() {
  const direct = await prefGet(REFRESH_TOKEN_KEY);
  if (direct) return direct;
  const sessionRaw = await prefGet(AUTH_USER_KEY);
  if (sessionRaw) {
    try {
      const parsed = JSON.parse(sessionRaw);
      if (parsed?.refreshToken) return parsed.refreshToken;
    } catch {
      // ignore
    }
  }
  return null;
}

export async function getStoredAuthSession() {
  const [sessionRaw, accessToken, refreshToken] = await Promise.all([
    prefGet(AUTH_USER_KEY),
    prefGet(ACCESS_TOKEN_KEY),
    prefGet(REFRESH_TOKEN_KEY),
  ]);

  let user = null;
  let sessionToken = null;
  let sessionRefresh = null;

  if (sessionRaw) {
    try {
      const parsed = JSON.parse(sessionRaw);
      user = parsed?.user || null;
      sessionToken = parsed?.token || null;
      sessionRefresh = parsed?.refreshToken || null;
    } catch {
      // ignore corrupted entry
    }
  }

  return {
    user,
    token: accessToken || sessionToken || null,
    refreshToken: refreshToken || sessionRefresh || null,
  };
}

export async function clearStoredAuthSession() {
  await Promise.all([
    prefRemove(ACCESS_TOKEN_KEY),
    prefRemove(REFRESH_TOKEN_KEY),
    prefRemove(AUTH_USER_KEY),
  ]);
}

export function getSyncStoredAccessToken() {
  if (typeof window === "undefined") return null;
  try {
    const direct = window.localStorage.getItem(ACCESS_TOKEN_KEY);
    if (direct) return direct;
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw)?.token || null : null;
  } catch {
    return null;
  }
}

export function getSyncStoredRefreshToken() {
  if (typeof window === "undefined") return null;
  try {
    const direct = window.localStorage.getItem(REFRESH_TOKEN_KEY);
    if (direct) return direct;
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw)?.refreshToken || null : null;
  } catch {
    return null;
  }
}

// Backward-compatible aliases
export const saveNativeRefreshToken = (refreshToken) => saveAuthSession({ refreshToken });
export const getNativeRefreshToken = getStoredRefreshToken;
export const clearNativeRefreshToken = clearStoredAuthSession;
