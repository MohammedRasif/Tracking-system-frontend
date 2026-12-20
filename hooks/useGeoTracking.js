"use client";

import { useCallback, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import {
  startDutySession,
  endDutySession,
  setTrackingStatus,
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
import { usePostLocationPingMutation, useSyncOfflineLocationsMutation } from "@/store/api/baseApi";
import { emitLocationUpdate } from "@/services/socket";
import {
  enqueueOfflineGpsPoint,
  flushOfflineGpsQueue,
  getOfflineGpsQueue,
} from "@/services/offlineQueue";
import { formatDurationHours, formatTime } from "@/lib/utils";

/**
 * Browser Geolocation Tracking Hook
 * - Starts ONLY after employee authorization & duty check-in.
 * - Uses navigator.geolocation.watchPosition while the app is active.
 * - Stops tracking cleanly after Check-out.
 * - Queues coordinates offline and auto-flushes once reconnected.
 * - Offers explicit Demo GPS fallback when desktop/browser lacks GPS permission during testing.
 */
export function useGeoTracking() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const tracking = useSelector((state) => state.tracking);
  const [postLocationPing] = usePostLocationPingMutation();
  const [syncOfflineLocations] = useSyncOfflineLocationsMutation();

  const watchIdRef = useRef(null);
  const simIntervalRef = useRef(null);

  const employeeId = user?.role === "employee" ? "emp-101" : user?.id || "emp-101";

  const stopWatchers = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
  }, []);

  const transmitPoint = useCallback(
    async (point) => {
      dispatch(updateCurrentPosition(point));
      dispatch(
        updateEmployeeLiveLocation({
          employeeId,
          lat: point.lat,
          lng: point.lng,
          accuracy: point.accuracy,
          speedKmh: point.speedKmh,
          status: "on_duty",
        })
      );

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        const nextQueue = enqueueOfflineGpsPoint({ employeeId, ...point });
        dispatch(setQueuedOfflineCount(nextQueue.length));
        dispatch(setTrackingStatus("paused_offline"));
        return;
      }

      emitLocationUpdate({ employeeId, ...point });
      try {
        await postLocationPing({ employeeId, ...point }).unwrap();
      } catch {
        const nextQueue = enqueueOfflineGpsPoint({ employeeId, ...point });
        dispatch(setQueuedOfflineCount(nextQueue.length));
      }
    },
    [dispatch, employeeId, postLocationPing]
  );

  // Auto-sync queued offline points when connectivity returns
  useEffect(() => {
    const handleOnline = async () => {
      const pending = getOfflineGpsQueue();
      if (!pending.length) return;
      const result = await flushOfflineGpsQueue((points) =>
        syncOfflineLocations(points).unwrap()
      );
      dispatch(setQueuedOfflineCount(result.remaining));
      if (result.synced > 0) {
        toast.success(`Synced ${result.synced} offline GPS point(s)`);
        if (tracking.isOnDuty) {
          dispatch(setTrackingStatus("active"));
        }
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [dispatch, syncOfflineLocations, tracking.isOnDuty]);

  // Clean up watcher on unmount
  useEffect(() => {
    return () => stopWatchers();
  }, [stopWatchers]);

  const startDemoSimulatedGps = useCallback(() => {
    stopWatchers();
    const nowIso = new Date().toISOString();
    let lat = 23.7925;
    let lng = 90.4078;

    dispatch(startDutySession({ checkInIso: nowIso }));
    dispatch(setTrackingStatus("simulated"));
    dispatch(setPermissionState("granted"));

    const firstPoint = {
      lat,
      lng,
      accuracy: 9,
      speedKmh: 12,
      timestamp: nowIso,
      isSimulated: true,
    };
    transmitPoint(firstPoint);
    dispatch(
      recordEmployeeCheckIn({
        employeeId,
        employeeName: user?.name || "Rose Akter",
        team: user?.team || "Dhaka North",
        timeLabel: formatTime(nowIso),
        locationLabel: "Banani Road 11, Dhaka (Demo GPS)",
        accuracy: 9,
      })
    );
    toast.success("Checked in with Demo GPS tracking active");

    simIntervalRef.current = setInterval(() => {
      lat = Number((lat + (Math.random() - 0.48) * 0.0008).toFixed(6));
      lng = Number((lng + (Math.random() - 0.48) * 0.0008).toFixed(6));
      transmitPoint({
        lat,
        lng,
        accuracy: Math.floor(6 + Math.random() * 8),
        speedKmh: Math.floor(5 + Math.random() * 18),
        timestamp: new Date().toISOString(),
        isSimulated: true,
      });
    }, 5000);
  }, [dispatch, employeeId, stopWatchers, transmitPoint, user]);

  const checkInAndStartTracking = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      dispatch(setPermissionState("unsupported"));
      dispatch(
        setGpsError(
          "Geolocation is not supported on this device browser. Use Demo GPS below to test."
        )
      );
      toast.error("Browser Geolocation not supported");
      return;
    }

    stopWatchers();
    const nowIso = new Date().toISOString();
    dispatch(startDutySession({ checkInIso: nowIso }));

    let checkedInRecorded = false;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, accuracy, speed } = position.coords;
        const speedKmh = speed && speed > 0 ? Math.round(speed * 3.6) : 0;
        const point = {
          lat: Number(latitude.toFixed(6)),
          lng: Number(longitude.toFixed(6)),
          accuracy: Math.round(accuracy || 15),
          speedKmh,
          timestamp: new Date().toISOString(),
          isSimulated: false,
        };

        dispatch(setPermissionState("granted"));
        dispatch(setTrackingStatus(navigator.onLine ? "active" : "paused_offline"));
        transmitPoint(point);

        if (!checkedInRecorded) {
          checkedInRecorded = true;
          dispatch(
            recordEmployeeCheckIn({
              employeeId,
              employeeName: user?.name || "Rose Akter",
              team: user?.team || "Dhaka North",
              timeLabel: formatTime(nowIso),
              locationLabel: `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`,
              accuracy: point.accuracy,
            })
          );
          toast.success(`Duty started! Live GPS locked (±${point.accuracy}m)`);
        }
      },
      (err) => {
        let msg = "Unable to acquire GPS signal.";
        if (err.code === 1) {
          dispatch(setPermissionState("denied"));
          msg =
            "Location permission denied. Enable GPS permission in browser settings, or start Demo GPS to test.";
        } else if (err.code === 2) {
          msg = "GPS position unavailable. Move near an open sky or check device Location Services.";
        } else if (err.code === 3) {
          msg = "GPS request timed out. Tap retry or use Demo GPS mode.";
        }
        dispatch(setGpsError(msg));
        if (!checkedInRecorded) {
          dispatch(endDutySession({ checkOutIso: null }));
        }
        toast.error(msg);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );
  }, [dispatch, employeeId, stopWatchers, transmitPoint, user]);

  const checkOutAndStopTracking = useCallback(() => {
    stopWatchers();
    const outIso = new Date().toISOString();
    const totalHours = formatDurationHours(tracking.checkInIso, outIso);
    dispatch(endDutySession({ checkOutIso: outIso }));
    dispatch(
      recordEmployeeCheckOut({
        employeeId,
        employeeName: user?.name || "Rose Akter",
        timeLabel: formatTime(outIso),
        totalHours,
      })
    );
    toast.success(`Checked out at ${formatTime(outIso)} — GPS tracking stopped`);
  }, [dispatch, employeeId, stopWatchers, tracking.checkInIso, user]);

  const manualSyncOfflineQueue = useCallback(async () => {
    const result = await flushOfflineGpsQueue((points) =>
      syncOfflineLocations(points).unwrap()
    );
    dispatch(setQueuedOfflineCount(result.remaining));
    if (result.synced > 0) {
      toast.success(`Synced ${result.synced} queued GPS point(s)`);
    } else if (result.remaining > 0) {
      toast.error("Still offline — queued points remain stored safely on device");
    } else {
      toast.info("All GPS points are already synced");
    }
  }, [dispatch, syncOfflineLocations]);

  return {
    tracking,
    checkInAndStartTracking,
    checkOutAndStopTracking,
    startDemoSimulatedGps,
    manualSyncOfflineQueue,
  };
}
