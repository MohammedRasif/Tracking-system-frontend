"use client";

import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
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
  recordEmployeeCheckIn,
  recordEmployeeCheckOut,
  updateEmployeeLiveLocation,
} from "@/store/slices/appDataSlice";
import {
  useCheckInMutation,
  useCheckOutMutation,
  useLazyGetActiveSessionQuery,
  usePostLocationPingMutation,
  useSyncOfflineLocationsMutation,
} from "@/store/api/baseApi";
import { emitLocationUpdate } from "@/services/socket";
import {
  enqueueOfflineGpsPoint,
  flushOfflineGpsQueue,
  getOfflineGpsQueueAsync,
} from "@/services/offlineQueue";
import {
  getCurrentOneShotPosition,
  startBackgroundTracking,
  stopBackgroundTracking,
} from "@/services/backgroundTracker";
import { formatDurationHours, formatTime } from "@/lib/utils";

/**
 * Employee Duty Check-In → Continuous Background Tracking → Check-Out Hook
 * - Resumes active session automatically via GET /api/v1/attendance/active-session
 * - Sends POST /api/v1/attendance/check-in, starts Web / Capacitor tracker at tracking.intervalSeconds
 * - Sends live points to POST /api/v1/locations/ping + emits employee:location_update via Socket.IO
 * - Queues offline points in IndexedDB/localStorage and flushes chronologically via POST /api/v1/locations/batch-sync
 * - Stops immediately on Check-Out (POST /api/v1/attendance/check-out), HTTP 409 trackingActive:false, or Socket tracking:stop
 */
export function useGeoTracking() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const isAuthenticated = useSelector((state) => state.auth.isAuthenticated);
  const tracking = useSelector((state) => state.tracking);

  const [triggerActiveSession] = useLazyGetActiveSessionQuery();
  const [checkInApi] = useCheckInMutation();
  const [checkOutApi] = useCheckOutMutation();
  const [postLocationPing] = usePostLocationPingMutation();
  const [syncOfflineLocations] = useSyncOfflineLocationsMutation();

  const trackerRunningRef = useRef(false);
  const employeeId = user?.role === "employee" ? user?.id || "emp-101" : user?.id || "emp-101";
  const mappedLocalEmpId = user?.email === "rose@fieldtrack.io" ? "emp-101" : employeeId;

  const stopTrackingCompletely = useCallback(async () => {
    trackerRunningRef.current = false;
    await stopBackgroundTracking();
  }, []);

  const transmitPoint = useCallback(
    async (point) => {
      dispatch(updateCurrentPosition(point));
      dispatch(
        updateEmployeeLiveLocation({
          employeeId: mappedLocalEmpId,
          lat: point.lat,
          lng: point.lng,
          accuracy: point.accuracy,
          speed: point.speed,
          batteryLevel: point.batteryLevel,
          status: "on_duty",
          timestamp: point.timestamp,
        })
      );

      const pingPayload = {
        lat: point.lat,
        lng: point.lng,
        accuracy: point.accuracy,
        speed: point.speed ?? 0,
        batteryLevel: point.batteryLevel ?? null,
        isBackground: Boolean(point.isBackground),
        timestamp: point.timestamp || new Date().toISOString(),
      };

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const nextQueue = await enqueueOfflineGpsPoint(pingPayload);
        dispatch(setQueuedOfflineCount(nextQueue.length));
        dispatch(setTrackingStatus("paused_offline"));
        return;
      }

      emitLocationUpdate({ employeeId: mappedLocalEmpId, ...pingPayload });

      try {
        await postLocationPing(pingPayload).unwrap();
        dispatch(setTrackingStatus("active"));
      } catch (err) {
        // Server indicates duty/tracking session ended (HTTP 409 + trackingActive: false)
        if (err?.status === 409 && err?.data?.trackingActive === false) {
          await stopTrackingCompletely();
          dispatch(endDutySession({ checkOutIso: new Date().toISOString() }));
          toast.info(err?.data?.message || "Duty session already closed — GPS tracking stopped.");
          return;
        }
        // Network/server outage -> persist offline for chronological batch-sync
        const nextQueue = await enqueueOfflineGpsPoint(pingPayload);
        dispatch(setQueuedOfflineCount(nextQueue.length));
        dispatch(setTrackingStatus("paused_offline"));
      }
    },
    [dispatch, mappedLocalEmpId, postLocationPing, stopTrackingCompletely]
  );

  const launchWatcher = useCallback(
    async (intervalSeconds = 30) => {
      if (trackerRunningRef.current) return;
      trackerRunningRef.current = true;

      const handle = await startBackgroundTracking({
        intervalSeconds,
        onLocation: (point) => {
          dispatch(setPermissionState("granted"));
          transmitPoint(point);
        },
        onError: (err) => {
          let msg = err?.message || "Unable to acquire GPS signal.";
          if (err?.code === 1) {
            dispatch(setPermissionState("denied"));
            msg = "Location permission denied. Please enable GPS access in your device settings.";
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
        trackerRunningRef.current = false;
        dispatch(setPermissionState("unsupported"));
      }
    },
    [dispatch, transmitPoint]
  );

  const flushQueueNow = useCallback(
    async (silent = false) => {
      const pending = await getOfflineGpsQueueAsync();
      if (!pending.length) {
        if (!silent) toast.info("All GPS points are already synced");
        return;
      }
      const result = await flushOfflineGpsQueue((points) =>
        syncOfflineLocations(points).unwrap()
      );
      dispatch(setQueuedOfflineCount(result.remaining));
      if (result.synced > 0) {
        toast.success(`Synced ${result.synced} offline GPS point(s)`);
        if (tracking.isOnDuty) {
          dispatch(setTrackingStatus("active"));
        }
      } else if (!silent && result.remaining > 0) {
        toast.error("Still offline — queued points remain stored safely on device");
      }
    },
    [dispatch, syncOfflineLocations, tracking.isOnDuty]
  );

  // Resume active duty session on app load / foreground resume (GET /api/v1/attendance/active-session)
  const checkAndResumeActiveSession = useCallback(async () => {
    if (!isAuthenticated || user?.role !== "employee") return;
    try {
      const res = await triggerActiveSession().unwrap();
      if (res?.trackingActive === true) {
        const intervalSec = res?.tracking?.intervalSeconds || 30;
        dispatch(
          startDutySession({
            checkInIso: res.checkInTime || res.attendance?.checkInAt || new Date().toISOString(),
            intervalSeconds: intervalSec,
            trackingStatus: "active",
          })
        );
        await launchWatcher(intervalSec);
        await flushQueueNow(true);
      } else if (res?.trackingActive === false && tracking.isOnDuty) {
        await stopTrackingCompletely();
        dispatch(endDutySession({ checkOutIso: res.checkOutTime || null }));
      }
    } catch {
      // Ignore network errors during background resume check
    }
  }, [
    dispatch,
    flushQueueNow,
    isAuthenticated,
    launchWatcher,
    stopTrackingCompletely,
    tracking.isOnDuty,
    triggerActiveSession,
    user?.role,
  ]);

  useEffect(() => {
    checkAndResumeActiveSession();

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        checkAndResumeActiveSession();
      }
    };
    const onOnline = () => {
      flushQueueNow(true);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, [checkAndResumeActiveSession, flushQueueNow]);

  const checkInAndStartTracking = useCallback(async () => {
    const nowIso = new Date().toISOString();
    dispatch(startDutySession({ checkInIso: nowIso, trackingStatus: "requesting" }));

    try {
      const initialPoint = await getCurrentOneShotPosition();
      dispatch(setPermissionState("granted"));

      const res = await checkInApi({
        lat: initialPoint.lat,
        lng: initialPoint.lng,
        accuracy: initialPoint.accuracy,
        timestamp: initialPoint.timestamp,
      }).unwrap();

      const intervalSec = res?.tracking?.intervalSeconds || 30;
      dispatch(
        startDutySession({
          checkInIso: nowIso,
          intervalSeconds: intervalSec,
          trackingStatus: navigator.onLine ? "active" : "paused_offline",
        })
      );

      dispatch(
        recordEmployeeCheckIn({
          employeeId: mappedLocalEmpId,
          employeeName: user?.name || "Rose Akter",
          team: user?.team || "Dhaka North",
          timeLabel: formatTime(nowIso),
          locationLabel:
            res?.attendance?.location ||
            `${initialPoint.lat.toFixed(4)}, ${initialPoint.lng.toFixed(4)}`,
          accuracy: initialPoint.accuracy,
        })
      );

      await transmitPoint(initialPoint);
      await launchWatcher(intervalSec);
      toast.success(`Checked in! Live GPS active (±${initialPoint.accuracy}m)`);
    } catch (err) {
      let msg = err?.data?.message || err?.message || "Unable to start GPS Check-In.";
      if (err?.code === 1) {
        dispatch(setPermissionState("denied"));
        msg = "Location permission denied. Please enable GPS access in your browser/device settings.";
      } else if (err?.code === 2) {
        msg = "GPS position unavailable. Move near an open sky or turn on Location Services.";
      } else if (err?.code === 3) {
        msg = "GPS lock timed out. Please tap retry.";
      }
      await stopTrackingCompletely();
      dispatch(endDutySession({ checkOutIso: null }));
      dispatch(setGpsError(msg));
      toast.error(msg);
    }
  }, [
    checkInApi,
    dispatch,
    launchWatcher,
    mappedLocalEmpId,
    stopTrackingCompletely,
    transmitPoint,
    user,
  ]);

  const checkOutAndStopTracking = useCallback(async () => {
    await stopTrackingCompletely();
    const outIso = new Date().toISOString();
    const totalHours = formatDurationHours(tracking.checkInIso, outIso);

    try {
      await checkOutApi({
        lat: tracking.currentPosition?.lat ?? null,
        lng: tracking.currentPosition?.lng ?? null,
        timestamp: outIso,
      }).unwrap();
    } catch {
      // Allow UI checkout even if temporarily offline; queue already synced
    }

    dispatch(endDutySession({ checkOutIso: outIso }));
    dispatch(
      recordEmployeeCheckOut({
        employeeId: mappedLocalEmpId,
        employeeName: user?.name || "Rose Akter",
        timeLabel: formatTime(outIso),
        totalHours,
      })
    );
    toast.success(`Checked out at ${formatTime(outIso)} — GPS tracking stopped`);
  }, [
    checkOutApi,
    dispatch,
    mappedLocalEmpId,
    stopTrackingCompletely,
    tracking.checkInIso,
    tracking.currentPosition,
    user,
  ]);

  return {
    tracking,
    checkInAndStartTracking,
    checkOutAndStopTracking,
    manualSyncOfflineQueue: () => flushQueueNow(false),
  };
}
