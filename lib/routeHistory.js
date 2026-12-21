import { formatTime } from "./utils";

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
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

function computeDistanceKm(points) {
  if (!Array.isArray(points) || points.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    total += haversineKm(
      points[i - 1].lat,
      points[i - 1].lng,
      points[i].lat,
      points[i].lng
    );
  }
  return Number(total.toFixed(2));
}

function formatTimeField(val) {
  if (!val) return null;
  if (typeof val === "string" && /^\d{1,2}:\d{2}(\s?[AP]M)?$/i.test(val.trim())) {
    return val.trim();
  }
  const formatted = formatTime(val);
  return formatted && formatted !== "--:--" ? formatted : String(val);
}

/**
 * Normalizes GET /locations/history/:employeeId?date=YYYY-MM-DD
 * and GET /locations/history/me?date=YYYY-MM-DD responses.
 */
export function parseRouteHistoryResponse(historyResponse) {
  const root =
    historyResponse?.data && !Array.isArray(historyResponse.data)
      ? historyResponse.data
      : historyResponse || {};

  const rawPoints =
    root.points ||
    historyResponse?.points ||
    root.route ||
    (Array.isArray(historyResponse?.data) ? historyResponse.data : null) ||
    (Array.isArray(historyResponse) ? historyResponse : []);

  const points = (Array.isArray(rawPoints) ? rawPoints : [])
    .map((pt, idx) => {
      const lat = Number(pt.lat ?? pt.latitude);
      const lng = Number(pt.lng ?? pt.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

      const rawTime = pt.time || pt.timestamp || pt.recordedAt || pt.createdAt;
      return {
        id: pt.id || pt._id || `${rawTime || idx}-${idx}`,
        lat,
        lng,
        label:
          pt.label ||
          pt.address ||
          pt.streetAddress ||
          `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        time: formatTimeField(rawTime) || "—",
        timestamp: pt.timestamp || pt.recordedAt || pt.createdAt || null,
        isBackground: Boolean(pt.isBackground),
        accuracy: pt.accuracy ?? null,
        speed: pt.speed ?? null,
        batteryLevel: pt.batteryLevel ?? null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.timestamp && b.timestamp) {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      return 0;
    });

  const apiSummary = root.summary || historyResponse?.summary || {};
  const session = root.session || root.attendance || historyResponse?.attendance || {};

  const totalPoints =
    apiSummary.totalPoints !== undefined ? Number(apiSummary.totalPoints) : points.length;
  const backgroundPoints =
    apiSummary.backgroundPoints !== undefined
      ? Number(apiSummary.backgroundPoints)
      : points.filter((p) => p.isBackground).length;
  const totalDistanceKm =
    apiSummary.totalDistanceKm !== undefined
      ? Number(apiSummary.totalDistanceKm)
      : computeDistanceKm(points);

  const checkInRaw =
    apiSummary.checkIn ||
    apiSummary.checkInTime ||
    apiSummary.checkInAt ||
    session.checkIn ||
    session.checkInTime ||
    session.checkInAt ||
    root.checkIn ||
    root.checkInTime ||
    (points.length > 0 ? points[0].time : null);

  const checkOutRaw =
    apiSummary.checkOut ||
    apiSummary.checkOutTime ||
    apiSummary.checkOutAt ||
    session.checkOut ||
    session.checkOutTime ||
    session.checkOutAt ||
    root.checkOut ||
    root.checkOutTime ||
    null;

  const isStillOnDuty = Boolean(
    apiSummary.isStillOnDuty ||
      apiSummary.stillOnDuty ||
      root.trackingActive ||
      historyResponse?.trackingActive ||
      session.trackingActive ||
      (checkInRaw && !checkOutRaw && points.length > 0)
  );

  return {
    points,
    summary: {
      totalPoints,
      backgroundPoints,
      totalDistanceKm: Number.isFinite(totalDistanceKm) ? totalDistanceKm : 0,
      checkIn: formatTimeField(checkInRaw) || "—",
      checkOut: checkOutRaw ? formatTimeField(checkOutRaw) : null,
      isStillOnDuty,
    },
  };
}
