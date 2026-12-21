import { createSlice } from "@reduxjs/toolkit";

/**
 * Real-Time Live State (ZERO dummy data)
 * Populated exclusively from GET /api/v1/locations/live and Socket.IO broadcasts.
 */
const initialState = {
  employees: [],
  liveNotifications: [],
};

function normalizeEmployee(item) {
  const rawLat = item.location?.lat ?? item.lat ?? item.latitude;
  const rawLng = item.location?.lng ?? item.lng ?? item.longitude;
  const lat = rawLat !== null && rawLat !== undefined && rawLat !== "" ? Number(rawLat) : NaN;
  const lng = rawLng !== null && rawLng !== undefined && rawLng !== "" ? Number(rawLng) : NaN;
  const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);

  return {
    id: item.id || item._id || item.employeeId || item.userId,
    code: item.code || item.employeeId || "",
    name: item.name || item.employeeName || "Employee",
    email: item.email || "",
    phone: item.phone || "",
    role: item.role || "employee",
    designation: item.designation || "",
    department: item.department || "",
    team: item.team || "",
    status: item.status || (item.trackingActive ? "on_duty" : "active"),
    attendanceStatus:
      item.attendanceStatus ||
      (item.status === "on_duty" ? "Present" : item.status === "absent" ? "Absent" : "Active"),
    batteryLevel: item.batteryLevel ?? item.battery ?? item.location?.batteryLevel ?? null,
    location: {
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      address: item.location?.address || item.address || "",
      accuracy: item.location?.accuracy ?? item.accuracy ?? null,
      speed: item.location?.speed ?? item.speed ?? null,
      batteryLevel: item.location?.batteryLevel ?? item.batteryLevel ?? item.battery ?? null,
      updatedAt: item.location?.updatedAt || item.updatedAt || item.timestamp || null,
    },
  };
}

const appDataSlice = createSlice({
  name: "appData",
  initialState,
  reducers: {
    setLiveEmployees(state, action) {
      const list = Array.isArray(action.payload) ? action.payload : [];
      state.employees = list.map(normalizeEmployee);
    },
    updateEmployeeLiveLocation(state, action) {
      const p = action.payload || {};
      const targetId = p.employeeId || p.userId || p.id || p._id;
      if (!targetId) return;

      const existing = state.employees.find(
        (e) => e.id === targetId || (e.code && e.code === targetId)
      );

      if (existing) {
        existing.location = {
          ...existing.location,
          lat: p.lat !== undefined ? Number(p.lat) : existing.location.lat,
          lng: p.lng !== undefined ? Number(p.lng) : existing.location.lng,
          accuracy: p.accuracy !== undefined ? Math.round(p.accuracy) : existing.location.accuracy,
          speed: p.speed !== undefined ? p.speed : existing.location.speed,
          batteryLevel:
            p.batteryLevel !== undefined && p.batteryLevel !== null
              ? p.batteryLevel
              : existing.location.batteryLevel,
          address: p.address || existing.location.address,
          updatedAt: p.updatedAt || p.timestamp || new Date().toISOString(),
        };
        if (p.batteryLevel !== undefined && p.batteryLevel !== null) {
          existing.batteryLevel = p.batteryLevel;
        }
        if (p.status) existing.status = p.status;
        if (p.name) existing.name = p.name;
      } else if (p.lat !== undefined && p.lng !== undefined) {
        state.employees.unshift(
          normalizeEmployee({
            ...p,
            id: targetId,
            status: p.status || "on_duty",
          })
        );
      }
    },
    updateEmployeeTrackingStatus(state, action) {
      const p = action.payload || {};
      const targetId = p.employeeId || p.userId || p.id || p._id;
      if (!targetId) return;

      const existing = state.employees.find(
        (e) => e.id === targetId || (e.code && e.code === targetId)
      );
      if (existing) {
        if (p.status) {
          existing.status = p.status;
        } else if (typeof p.trackingActive === "boolean") {
          existing.status = p.trackingActive ? "on_duty" : "active";
        }
        if (p.attendanceStatus) existing.attendanceStatus = p.attendanceStatus;
        if (p.updatedAt || p.timestamp) {
          existing.location.updatedAt = p.updatedAt || p.timestamp;
        }
      }
    },
    pushLiveNotification(state, action) {
      if (action.payload) {
        state.liveNotifications.unshift(action.payload);
      }
    },
    clearLiveState(state) {
      state.employees = [];
      state.liveNotifications = [];
    },
  },
});

export const {
  setLiveEmployees,
  updateEmployeeLiveLocation,
  updateEmployeeTrackingStatus,
  pushLiveNotification,
  clearLiveState,
} = appDataSlice.actions;

export default appDataSlice.reducer;
