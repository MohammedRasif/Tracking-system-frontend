"use client";

import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { App as CapacitorApp } from "@capacitor/app";
import { toast } from "sonner";
import { setAuthTokens } from "@/store/slices/authSlice";
import {
  startDutySession,
  endDutySession,
  setTrackingStatus,
  setTrackerMode,
  setPermissionState,
  updateCurrentPosition,
  setGpsError,
  setQueuedOfflineCount,
} from "@/store/slices/trackingSlice";
import {
  useCheckInMutation,
  useCheckOutMutation,
  useLazyGetActiveSessionQuery,
} from "@/store/api/baseApi";
import {
  flushBackgroundOfflineQueue,
  getCurrentOneShotPosition,
  openNativeLocationSettings,
  startBackgroundTracking,
  stopBackgroundTracking,
  transmitBackgroundLocationPoint,
} from "@/services/backgroundTracker";
import { isNativeCapacitorPlatform } from "@/services/platformAuth";
import { formatTime } from "@/lib/utils";

function extractSessionPayload(res) {
  const root = res?.data && typeof res.data === "object" ? res.data : res || {};
  const trackingActive =
    typeof root.trackingActive === "boolean"
      ? root.trackingActive
      : typeof res?.trackingActive === "boolean"
      ? res.trackingActive
      : null;

  const intervalSeconds =
    root.trackingConfig?.intervalSeconds ||
    res?.trackingConfig?.intervalSeconds ||
    root.tracking?.intervalSeconds ||
    res?.tracking?.intervalSeconds ||
    30;

  const checkInIso =
    root.checkInTime ||
    root.checkInAt ||
    root.attendance?.checkInAt ||
    root.attendance?.checkIn ||
    root.session?.checkInAt ||
    res?.attendance?.checkInAt ||
    null;

  const checkOutIso =
    root.checkOutTime ||
    root.checkOutAt ||
    root.attendance?.checkOutAt ||
    root.attendance?.checkOut ||
    null;

  return { trackingActive, intervalSeconds, checkInIso, checkOutIso };
}

/**
 * Shared tracker callbacks bound to Redux so both foreground & background pings,
 * 401 token refreshes, offline queue flushes, and HTTP 409 server stops keep UI synced.
 */
function useTrackerLifecycleActions() {
  const dispatch = useDispatch();
  const isOnDuty = useSelector((state) => state.tracking.isOnDuty);

  const launchWatcher = useCallback(
    async (intervalSeconds = 30) => {
      const handle = await startBackgroundTracking({
        intervalSeconds,
        onLocation: (point) => {
          dispatch(setPermissionState("granted"));
          dispatch(updateCurrentPosition(point));
        },
        onPingSuccess: () => {
          dispatch(setTrackingStatus("active"));
        },
        onOfflineQueued: (queueCount) => {
          dispatch(setQueuedOfflineCount(queueCount));
          dispatch(setTrackingStatus("paused_offline"));
        },
        onQueueSynced: (result) => {
          dispatch(setQueuedOfflineCount(result.remaining));
          if (result.synced > 0) {
            toast.success(`Synced ${result.synced} offline GPS point(s)`);
            dispatch(setTrackingStatus("active"));
          }
        },
        onTokensRefreshed: ({ token, refreshToken }) => {
          dispatch(setAuthTokens({ token, refreshToken }));
        },
        onStoppedByServer: (serverData) => {
          dispatch(endDutySession({ checkOutIso: new Date().toISOString() }));
          toast.info(serverData?.message || "Duty session ended — GPS tracking stopped.");
        },
        onError: (err) => {
          let msg = err?.message || "Unable to acquire GPS signal.";
          if (err?.code === 1) {
            dispatch(setPermissionState("denied"));
            msg =
              "Location permission denied. Please enable location access in your device settings.";
          } else if (err?.code === 2) {
            msg = "GPS position unavailable. Move to an open area or enable Location Services.";
          } else if (err?.code === 3) {
            msg = "GPS request timed out. Please tap retry.";
          }
          dispatch(setGpsError(msg));
        },
      });

      if (handle?.mode) {
        dispatch(setTrackerMode(handle.mode));
      }
      if (handle?.mode === "unsupported") {
        dispatch(setPermissionState("unsupported"));
      }
    },
    [dispatch]
  );

  const flushQueueNow = useCallback(
    async (silent = false) => {
      const result = await flushBackgroundOfflineQueue();
      dispatch(setQueuedOfflineCount(result.remaining));
      if (result.synced > 0) {
        if (isOnDuty) {
          dispatch(setTrackingStatus("active"));
        }
      } else if (!silent && result.remaining === 0) {
        toast.info("All GPS points are already synced");
      } else if (!silent && result.remaining > 0) {
        toast.error("Sync failed — queued points remain stored safely on device");
      }
    },
    [dispatch, isOnDuty]
  );

  return { launchWatcher, flushQueueNow };
}

/**
 * Mount ONCE inside EmployeeShell.
 * Calls GET /attendance/active-session on app load, refresh, login, tab focus,
 * and native Capacitor app resume so "On Duty" state and GPS tracking persist automatically.
 * STRICT: NEVER calls POST /attendance/check-out or stopBackgroundTracking on unmount/close/refresh.
 */
export function useActiveSessionBootstrap() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const token = useSelector((state) => state.auth.token);
  const isOnDuty = useSelector((state) => state.tracking.isOnDuty);
  const trackingStatus = useSelector((state) => state.tracking.trackingStatus);

  const [triggerActiveSession] = useLazyGetActiveSessionQuery();
  const { launchWatcher, flushQueueNow } = useTrackerLifecycleActions();
  const syncingRef = useRef(false);
  const isOnDutyRef = useRef(isOnDuty);
  const trackingStatusRef = useRef(trackingStatus);

  useEffect(() => {
    isOnDutyRef.current = isOnDuty;
    trackingStatusRef.current = trackingStatus;
  }, [isOnDuty, trackingStatus]);

  const syncActiveSession = useCallback(async () => {
    if (!isAuthenticated || !token || user?.role !== "employee") return;
    // Do not interrupt an in-flight Check-In GPS acquisition / API request
    if (syncingRef.current || trackingStatusRef.current === "requesting") return;
    syncingRef.current = true;

    try {
      // preferCacheValue: false ensures fresh server status every time
      const res = await triggerActiveSession(undefined, false).unwrap();
      const { trackingActive, intervalSeconds, checkInIso, checkOutIso } =
        extractSessionPayload(res);

      if (trackingActive === true) {
        dispatch(
          startDutySession({
            checkInIso: checkInIso || new Date().toISOString(),
            intervalSeconds,
            trackingStatus: navigator.onLine ? "active" : "paused_offline",
          })
        );
        await launchWatcher(intervalSeconds);
        await flushQueueNow(true);
      } else if (trackingActive === false && isOnDutyRef.current) {
        // Server confirmed duty session is no longer active
        await stopBackgroundTracking();
        dispatch(endDutySession({ checkOutIso: checkOutIso || null }));
      }
    } catch {
      // Never end duty or check out on transient network errors
    } finally {
      syncingRef.current = false;
    }
  }, [
    dispatch,
    flushQueueNow,
    isAuthenticated,
    launchWatcher,
    token,
    triggerActiveSession,
    user?.role,
  ]);

  useEffect(() => {
    syncActiveSession();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        syncActiveSession();
      }
    };
    const onWindowFocus = () => {
      syncActiveSession();
    };
    const onOnline = () => {
      flushQueueNow(true);
      syncActiveSession();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onWindowFocus);
    window.addEventListener("online", onOnline);

    // Native Android/iOS Capacitor resume listener
    let capAppHandle = null;
    if (isNativeCapacitorPlatform() && typeof CapacitorApp?.addListener === "function") {
      CapacitorApp.addListener("appStateChange", ({ isActive }) => {
        if (isActive) {
          syncActiveSession();
        }
      })
        .then((handle) => {
          capAppHandle = handle;
        })
        .catch(() => {
          // ignore if plugin unavailable
        });
    }

    // STRICT: Cleanup ONLY detaches event listeners; NEVER calls check-out or stops tracking
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onWindowFocus);
      window.removeEventListener("online", onOnline);
      if (capAppHandle && typeof capAppHandle.remove === "function") {
        capAppHandle.remove();
      }
    };
  }, [syncActiveSession, flushQueueNow]);
}

/**
 * Employee Duty Check-In & Confirmed Check-Out Controls Hook
 * - STRICT NO AUTO CHECK-OUT: checkOutAndStopTracking requires { confirmed: true }
 *   from the Check-Out Confirmation Modal.
 */
export function useGeoTracking() {
  const dispatch = useDispatch();
  const tracking = useSelector((state) => state.tracking);

  const [checkInApi, { isLoading: isCheckingIn }] = useCheckInMutation();
  const [checkOutApi, { isLoading: isCheckingOut }] = useCheckOutMutation();
  const { launchWatcher, flushQueueNow } = useTrackerLifecycleActions();

  const checkInAndStartTracking = useCallback(async () => {
    const nowIso = new Date().toISOString();
    dispatch(setGpsError(null));
    dispatch(setTrackingStatus("requesting"));

    try {
      const initialPoint = await getCurrentOneShotPosition();
      dispatch(setPermissionState("granted"));
      dispatch(updateCurrentPosition(initialPoint));

      const res = await checkInApi({
        lat: initialPoint.lat,
        lng: initialPoint.lng,
        accuracy: initialPoint.accuracy,
        timestamp: initialPoint.timestamp,
      }).unwrap();

      const { intervalSeconds, checkInIso } = extractSessionPayload(res);

      dispatch(
        startDutySession({
          checkInIso: checkInIso || nowIso,
          intervalSeconds,
          trackingStatus: navigator.onLine ? "active" : "paused_offline",
        })
      );

      await launchWatcher(intervalSeconds);
      await transmitBackgroundLocationPoint(initialPoint);

      toast.success(`Checked in! Background GPS active (±${initialPoint.accuracy}m)`);
    } catch (err) {
      let msg = err?.data?.message || err?.message || "Unable to complete Check-In.";
      if (err?.code === 1) {
        dispatch(setPermissionState("denied"));
        msg = "Location permission denied. Please enable GPS access in your device settings.";
      } else if (err?.code === 2) {
        msg = "GPS position unavailable. Move near an open sky or turn on Location Services.";
      } else if (err?.code === 3) {
        msg = "GPS lock timed out. Please tap retry.";
      }
      await stopBackgroundTracking();
      dispatch(setTrackingStatus("idle"));
      dispatch(setGpsError(msg));
      toast.error(msg);
    }
  }, [checkInApi, dispatch, launchWatcher]);

  /**
   * Manual Confirmed Check-Out ONLY.
   * Refuses execution unless explicitly called with { confirmed: true } from the Confirmation Modal.
   */
  const checkOutAndStopTracking = useCallback(
    async ({ confirmed = false } = {}) => {
      if (!confirmed) {
        return false;
      }

      const outIso = new Date().toISOString();

      try {
        // Flush any remaining queued GPS points before finalizing Check-Out
        await flushBackgroundOfflineQueue();

        // Capture latest GPS point if possible for final check-out coordinate
        let finalLat = tracking.currentPosition?.lat ?? null;
        let finalLng = tracking.currentPosition?.lng ?? null;
        try {
          const fresh = await getCurrentOneShotPosition();
          finalLat = fresh.lat;
          finalLng = fresh.lng;
        } catch {
          // use last known position if fresh fix unavailable
        }

        await checkOutApi({
          lat: finalLat,
          lng: finalLng,
          timestamp: outIso,
        }).unwrap();

        await stopBackgroundTracking();
        dispatch(endDutySession({ checkOutIso: outIso }));
        toast.success(`Checked out at ${formatTime(outIso)} — GPS tracking stopped`);
        return true;
      } catch (err) {
        toast.error(err?.data?.message || "Check-out request failed. You remain On Duty.");
        return false;
      }
    },
    [checkOutApi, dispatch, tracking.currentPosition]
  );

  return {
    tracking,
    isCheckingIn,
    isCheckingOut,
    checkInAndStartTracking,
    checkOutAndStopTracking,
    manualSyncOfflineQueue: () => flushQueueNow(false),
    openLocationSettings: openNativeLocationSettings,
  };
}
