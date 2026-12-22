"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

function computeBearing(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * Smooth requestAnimationFrame route playback engine.
 * Interpolates a moving GPS marker smoothly point-to-point along routePoints
 * and builds the traveled trail polyline up to the current playback position.
 */
export function useRoutePlayback(routePoints = [], onStopIndexChange) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1); // 1 | 2 | 4
  const [rawProgress, setRawProgress] = useState(0); // 0 .. routePoints.length - 1
  const [hasStarted, setHasStarted] = useState(false);

  const maxIndex = Math.max(0, routePoints.length - 1);
  const progress = Math.min(rawProgress, maxIndex);

  const rafRef = useRef(null);
  const lastFrameMsRef = useRef(null);
  const lastReportedStopRef = useRef(0);
  const progressRef = useRef(progress);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  useEffect(() => {
    if (!isPlaying || maxIndex === 0) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameMsRef.current = null;
      return;
    }

    // Segments per second (smooth gliding speed scaled by 1x / 2x / 4x)
    const segmentsPerSecond = 0.55 * speed;

    const tick = (nowMs) => {
      if (lastFrameMsRef.current === null) {
        lastFrameMsRef.current = nowMs;
      }
      const deltaSec = Math.min(0.1, (nowMs - lastFrameMsRef.current) / 1000);
      lastFrameMsRef.current = nowMs;

      const next = Math.min(maxIndex, progressRef.current + deltaSec * segmentsPerSecond);
      progressRef.current = next;
      setRawProgress(next);

      const currentIdx = Math.floor(next);
      if (currentIdx !== lastReportedStopRef.current) {
        lastReportedStopRef.current = currentIdx;
        onStopIndexChange?.(currentIdx);
      }

      if (next >= maxIndex) {
        setIsPlaying(false);
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      lastFrameMsRef.current = null;
    };
  }, [isPlaying, maxIndex, speed, onStopIndexChange]);

  const togglePlay = useCallback(() => {
    if (maxIndex === 0) return;
    setHasStarted(true);
    setIsPlaying((prev) => {
      if (!prev && progressRef.current >= maxIndex) {
        progressRef.current = 0;
        lastReportedStopRef.current = 0;
        setRawProgress(0);
        onStopIndexChange?.(0);
      }
      return !prev;
    });
  }, [maxIndex, onStopIndexChange]);

  const resetPlayback = useCallback(() => {
    setIsPlaying(false);
    setHasStarted(false);
    progressRef.current = 0;
    lastReportedStopRef.current = 0;
    setRawProgress(0);
  }, []);

  const seekTo = useCallback(
    (value) => {
      const clamped = Math.max(0, Math.min(maxIndex, Number(value) || 0));
      setHasStarted(true);
      progressRef.current = clamped;
      setRawProgress(clamped);
      const idx = Math.floor(clamped);
      lastReportedStopRef.current = idx;
      onStopIndexChange?.(idx);
    },
    [maxIndex, onStopIndexChange]
  );

  const cycleSpeed = useCallback(() => {
    setSpeed((prev) => (prev === 1 ? 2 : prev === 2 ? 4 : 1));
  }, []);

  const { playbackPosition, traveledPositions } = useMemo(() => {
    if (!hasStarted || routePoints.length < 2) {
      return { playbackPosition: null, traveledPositions: [] };
    }

    const idx = Math.min(Math.floor(progress), routePoints.length - 2);
    const frac = Math.max(0, Math.min(1, progress - idx));
    const startPt = routePoints[idx];
    const endPt = routePoints[idx + 1];

    const lat = startPt.lat + (endPt.lat - startPt.lat) * frac;
    const lng = startPt.lng + (endPt.lng - startPt.lng) * frac;
    const bearing = computeBearing(startPt.lat, startPt.lng, endPt.lat, endPt.lng);
    const activePt = frac > 0.5 ? endPt : startPt;

    const trail = routePoints.slice(0, idx + 1).map((p) => [p.lat, p.lng]);
    trail.push([lat, lng]);

    return {
      playbackPosition: {
        lat,
        lng,
        bearing,
        label: activePt.label,
        time: activePt.time,
        isBackground: activePt.isBackground,
      },
      traveledPositions: trail,
    };
  }, [hasStarted, progress, routePoints]);

  return {
    isPlaying,
    speed,
    progress,
    maxIndex,
    playbackPosition,
    traveledPositions,
    canPlay: routePoints.length > 1,
    togglePlay,
    resetPlayback,
    seekTo,
    cycleSpeed,
  };
}
