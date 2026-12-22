"use client";

/**
 * 100% Free OpenStreetMap Road-Snapped Routing Service (OSRM Public API — No API Key Required)
 * Converts chronological GPS points into real road-following coordinates so Location History
 * draws cleanly along the actual roads traveled instead of straight point-to-point lines.
 */

const OSRM_BASE = "https://router.project-osrm.org/route/v1/driving";
const MAX_WAYPOINTS_PER_CHUNK = 25;
const MIN_STEP_METERS = 18;
const roadRouteCache = new Map();

function haversineMeters(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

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
 * Removes stationary GPS jitter (< 18m apart) while always keeping Start & End points.
 */
function simplifyWaypoints(points) {
  if (!Array.isArray(points) || points.length <= 2) return points || [];
  const kept = [points[0]];
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = kept[kept.length - 1];
    const curr = points[i];
    if (haversineMeters(prev.lat, prev.lng, curr.lat, curr.lng) >= MIN_STEP_METERS) {
      kept.push(curr);
    }
  }
  const last = points[points.length - 1];
  const prevLast = kept[kept.length - 1];
  if (haversineMeters(prevLast.lat, prevLast.lng, last.lat, last.lng) >= 3 || kept.length === 1) {
    kept.push(last);
  }
  return kept;
}

async function fetchOsrmChunk(chunk, signal) {
  const coordStr = chunk.map((p) => `${p.lng},${p.lat}`).join(";");
  const url = `${OSRM_BASE}/${coordStr}?overview=full&geometries=geojson&steps=false`;

  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), 8000);
  const onParentAbort = () => timeoutController.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const res = await fetch(url, { signal: timeoutController.signal });
    if (!res.ok) return null;
    const data = await res.json();
    const coords = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) return null;
    // GeoJSON returns [lng, lat] — convert to Leaflet [lat, lng]
    return coords.map(([lng, lat]) => [lat, lng]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

/**
 * Computes evenly spaced directional arrow markers along the snapped road polyline
 * so direction of travel from START -> END is immediately visible on the map.
 */
export function computeRoadDirectionArrows(roadCoords = [], maxArrows = 10) {
  if (!Array.isArray(roadCoords) || roadCoords.length < 2) return [];

  let totalMeters = 0;
  const segmentLengths = [];
  for (let i = 1; i < roadCoords.length; i += 1) {
    const dist = haversineMeters(
      roadCoords[i - 1][0],
      roadCoords[i - 1][1],
      roadCoords[i][0],
      roadCoords[i][1]
    );
    segmentLengths.push(dist);
    totalMeters += dist;
  }

  if (totalMeters < 80) return [];

  const arrowCount = Math.min(maxArrows, Math.max(2, Math.floor(totalMeters / 350)));
  const interval = totalMeters / (arrowCount + 1);
  const arrows = [];

  let accumulated = 0;
  let nextTarget = interval;

  for (let i = 1; i < roadCoords.length && arrows.length < arrowCount; i += 1) {
    const segLen = segmentLengths[i - 1];
    if (segLen <= 0) continue;

    while (accumulated + segLen >= nextTarget && arrows.length < arrowCount) {
      const ratio = (nextTarget - accumulated) / segLen;
      const lat = roadCoords[i - 1][0] + (roadCoords[i][0] - roadCoords[i - 1][0]) * ratio;
      const lng = roadCoords[i - 1][1] + (roadCoords[i][1] - roadCoords[i - 1][1]) * ratio;
      const bearing = computeBearing(
        roadCoords[i - 1][0],
        roadCoords[i - 1][1],
        roadCoords[i][0],
        roadCoords[i][1]
      );
      arrows.push({ lat, lng, bearing });
      nextTarget += interval;
    }

    accumulated += segLen;
  }

  return arrows;
}

/**
 * Snaps an array of chronological GPS points ({ lat, lng }) onto real OSM roads via OSRM.
 * Falls back smoothly per-chunk to raw GPS coordinates if OSRM is unreachable.
 */
export async function snapRouteToRoads(routePoints = [], signal) {
  const valid = (Array.isArray(routePoints) ? routePoints : []).filter(
    (p) => typeof p?.lat === "number" && typeof p?.lng === "number"
  );

  if (valid.length < 2) {
    return {
      roadCoords: valid.map((p) => [p.lat, p.lng]),
      arrows: [],
      snapped: false,
    };
  }

  const simplified = simplifyWaypoints(valid);
  if (simplified.length < 2) {
    return {
      roadCoords: valid.map((p) => [p.lat, p.lng]),
      arrows: [],
      snapped: false,
    };
  }

  const cacheKey = simplified
    .map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`)
    .join("|");

  if (roadRouteCache.has(cacheKey)) {
    return roadRouteCache.get(cacheKey);
  }

  // Split into overlapping chunks of max 25 waypoints so long routes stay well within URL limits
  const chunks = [];
  for (let i = 0; i < simplified.length - 1; i += MAX_WAYPOINTS_PER_CHUNK - 1) {
    const end = Math.min(i + MAX_WAYPOINTS_PER_CHUNK, simplified.length);
    const slice = simplified.slice(i, end);
    if (slice.length >= 2) {
      chunks.push(slice);
    }
    if (end >= simplified.length) break;
  }

  const stitched = [];
  let anySnapped = false;

  for (let c = 0; c < chunks.length; c += 1) {
    if (signal?.aborted) {
      return null;
    }
    const chunk = chunks[c];
    const snappedSegment = await fetchOsrmChunk(chunk, signal);
    const segmentCoords = snappedSegment || chunk.map((p) => [p.lat, p.lng]);
    if (snappedSegment) anySnapped = true;

    if (stitched.length === 0) {
      stitched.push(...segmentCoords);
    } else {
      // Avoid duplicating the shared anchor coordinate between consecutive chunks
      stitched.push(...segmentCoords.slice(1));
    }
  }

  const result = {
    roadCoords: stitched,
    arrows: computeRoadDirectionArrows(stitched),
    snapped: anySnapped,
  };

  if (roadRouteCache.size > 40) {
    const oldestKey = roadRouteCache.keys().next().value;
    roadRouteCache.delete(oldestKey);
  }
  roadRouteCache.set(cacheKey, result);

  return result;
}
