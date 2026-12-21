"use client";

/**
 * Chronological Offline GPS Synchronization Queue
 * Persists offline GPS points in IndexedDB with localStorage fallback so points
 * survive app restarts and flush in strict chronological order via POST /locations/batch-sync.
 */

const LS_QUEUE_KEY = "fieldtrack_offline_gps_queue_v2";
const IDB_NAME = "fieldtrack_gps_db";
const IDB_STORE = "offline_pings";
const MAX_QUEUED_POINTS = 500;

function openQueueDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function readLocalQueue() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalQueue(points) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_QUEUE_KEY, JSON.stringify(points.slice(-MAX_QUEUED_POINTS)));
  } catch {
    // storage full fallback
  }
}

export function getOfflineGpsQueue() {
  return readLocalQueue().sort(
    (a, b) => new Date(a.timestamp || a.queuedAt).getTime() - new Date(b.timestamp || b.queuedAt).getTime()
  );
}

export async function getOfflineGpsQueueAsync() {
  try {
    const db = await openQueueDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result || []).sort(
          (a, b) => new Date(a.timestamp || a.queuedAt).getTime() - new Date(b.timestamp || b.queuedAt).getTime()
        );
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return getOfflineGpsQueue();
  }
}

export async function enqueueOfflineGpsPoint(point) {
  const entry = {
    lat: point.lat,
    lng: point.lng,
    accuracy: point.accuracy ?? null,
    speed: point.speed ?? null,
    batteryLevel: point.batteryLevel ?? null,
    isBackground: Boolean(point.isBackground),
    timestamp: point.timestamp || new Date().toISOString(),
    queuedAt: new Date().toISOString(),
  };

  // Mirror synchronously to localStorage
  const current = readLocalQueue();
  const next = [...current.slice(-(MAX_QUEUED_POINTS - 1)), entry];
  writeLocalQueue(next);

  // Also persist in IndexedDB for durable storage
  try {
    const db = await openQueueDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).add(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // localStorage mirror already saved
  }

  return next;
}

export async function clearOfflineGpsQueue() {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LS_QUEUE_KEY);
    } catch {
      // ignore
    }
  }
  try {
    const db = await openQueueDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export async function flushOfflineGpsQueue(senderFn) {
  const queue = await getOfflineGpsQueueAsync();
  if (!queue.length) return { synced: 0, remaining: 0 };
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { synced: 0, remaining: queue.length };
  }

  // Strip local IndexedDB auto-increment keys and sort chronologically
  const chronologicalPoints = queue
    .map(({ id: _id, ...rest }) => rest)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  try {
    await senderFn(chronologicalPoints);
    await clearOfflineGpsQueue();
    return { synced: chronologicalPoints.length, remaining: 0 };
  } catch {
    return { synced: 0, remaining: chronologicalPoints.length };
  }
}
