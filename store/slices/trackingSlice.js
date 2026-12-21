import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isOnDuty: false,
  checkInIso: null,
  checkOutIso: null,
  intervalSeconds: 30,
  trackerMode: "web_geolocation", // web_geolocation | capacitor_background
  trackingStatus: "idle", // idle | requesting | active | error | paused_offline
  permissionState: "prompt", // prompt | granted | denied | unsupported
  currentPosition: null, // { lat, lng, accuracy, speed, batteryLevel, isBackground, timestamp }
  lastSyncedAt: null,
  gpsError: null,
  isOnline: true,
  queuedOfflineCount: 0,
  routeTrail: [],
  socketConnected: false,
  socketMode: "demo", // 'live' | 'demo'
};

const trackingSlice = createSlice({
  name: "tracking",
  initialState,
  reducers: {
    startDutySession(state, action) {
      const nowIso = action.payload?.checkInIso || new Date().toISOString();
      state.isOnDuty = true;
      state.checkInIso = nowIso;
      state.checkOutIso = null;
      if (action.payload?.intervalSeconds) {
        state.intervalSeconds = action.payload.intervalSeconds;
      }
      if (action.payload?.trackerMode) {
        state.trackerMode = action.payload.trackerMode;
      }
      state.trackingStatus = action.payload?.trackingStatus || "requesting";
      state.gpsError = null;
    },
    endDutySession(state, action) {
      state.isOnDuty = false;
      if (action.payload?.checkOutIso !== undefined) {
        state.checkOutIso = action.payload.checkOutIso;
      } else {
        state.checkOutIso = new Date().toISOString();
      }
      state.trackingStatus = "idle";
      state.gpsError = null;
    },
    setTrackingStatus(state, action) {
      state.trackingStatus = action.payload;
    },
    setTrackerMode(state, action) {
      state.trackerMode = action.payload;
    },
    setPermissionState(state, action) {
      state.permissionState = action.payload;
    },
    updateCurrentPosition(state, action) {
      const pos = action.payload;
      state.currentPosition = pos;
      state.gpsError = null;
      state.lastSyncedAt = pos.timestamp || new Date().toISOString();
      state.routeTrail = [...state.routeTrail.slice(-99), pos];
    },
    setGpsError(state, action) {
      state.gpsError = action.payload;
      if (action.payload) {
        state.trackingStatus = "error";
      }
    },
    setOnlineStatus(state, action) {
      state.isOnline = action.payload;
    },
    setQueuedOfflineCount(state, action) {
      state.queuedOfflineCount = action.payload;
    },
    setSocketState(state, action) {
      state.socketConnected = action.payload.connected;
      state.socketMode = action.payload.mode || state.socketMode;
    },
  },
});

export const {
  startDutySession,
  endDutySession,
  setTrackingStatus,
  setTrackerMode,
  setPermissionState,
  updateCurrentPosition,
  setGpsError,
  setOnlineStatus,
  setQueuedOfflineCount,
  setSocketState,
} = trackingSlice.actions;

export default trackingSlice.reducer;
