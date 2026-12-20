import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  isOnDuty: false,
  checkInIso: null,
  checkOutIso: null,
  trackingStatus: "idle", // idle | requesting | active | error | paused_offline | simulated
  permissionState: "prompt", // prompt | granted | denied | unsupported
  currentPosition: null, // { lat, lng, accuracy, speed, timestamp }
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
      state.trackingStatus = "requesting";
      state.gpsError = null;
    },
    endDutySession(state, action) {
      state.isOnDuty = false;
      state.checkOutIso = action.payload?.checkOutIso || new Date().toISOString();
      state.trackingStatus = "idle";
      state.gpsError = null;
    },
    setTrackingStatus(state, action) {
      state.trackingStatus = action.payload;
    },
    setPermissionState(state, action) {
      state.permissionState = action.payload;
    },
    updateCurrentPosition(state, action) {
      const pos = action.payload;
      state.currentPosition = pos;
      state.gpsError = null;
      state.lastSyncedAt = pos.timestamp || new Date().toISOString();
      state.routeTrail = [...state.routeTrail.slice(-59), pos];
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
    resetDutyDemo(state) {
      state.isOnDuty = false;
      state.checkInIso = null;
      state.checkOutIso = null;
      state.trackingStatus = "idle";
      state.routeTrail = [];
      state.gpsError = null;
    },
  },
});

export const {
  startDutySession,
  endDutySession,
  setTrackingStatus,
  setPermissionState,
  updateCurrentPosition,
  setGpsError,
  setOnlineStatus,
  setQueuedOfflineCount,
  setSocketState,
  resetDutyDemo,
} = trackingSlice.actions;

export default trackingSlice.reducer;
