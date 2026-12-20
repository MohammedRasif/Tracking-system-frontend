/**
 * Offline GPS Synchronization Queue
 * Persists GPS points in localStorage when network fails and syncs once online.
 */

const QUEUE_KEY = "fieldtrack_offline_gps_queue_v1";

export function getOfflineGpsQueue() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineGpsPoint(point) {
  if (typeof window === "undefined") return [];
  const current = getOfflineGpsQueue();
  const next = [...current.slice(-199), { ...point, queuedAt: new Date().toISOString() }];
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(next));
  } catch {
    // storage quota fallback
  }
  return next;
}

export function clearOfflineGpsQueue() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(QUEUE_KEY);
  } catch {
    // ignore
  }
}

export async function flushOfflineGpsQueue(senderFn) {
  const queue = getOfflineGpsQueue();
  if (!queue.length) return { synced: 0, remaining: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, remaining: queue.length };
  }

  try {
    await senderFn(queue);
    clearOfflineGpsQueue();
    return { synced: queue.length, remaining: 0 };
  } catch {
    return { synced: 0, remaining: queue.length };
  }
}
