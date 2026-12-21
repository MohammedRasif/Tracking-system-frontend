import { createSlice } from "@reduxjs/toolkit";
import {
  INITIAL_EMPLOYEES,
  INITIAL_ATTENDANCE,
  INITIAL_FIELD_VISITS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  LOCATION_ROUTES_HISTORY,
} from "@/lib/mockData";

const initialState = {
  employees: INITIAL_EMPLOYEES,
  attendance: INITIAL_ATTENDANCE,
  fieldVisits: INITIAL_FIELD_VISITS,
  notifications: INITIAL_NOTIFICATIONS,
  settings: INITIAL_SETTINGS,
  routeHistory: LOCATION_ROUTES_HISTORY,
};

const appDataSlice = createSlice({
  name: "appData",
  initialState,
  reducers: {
    setLiveEmployees(state, action) {
      const list = Array.isArray(action.payload) ? action.payload : [];
      if (list.length > 0) {
        state.employees = list.map((item) => ({
          id: item.id || item._id || item.employeeId,
          code: item.code || item.employeeId || "EMP",
          name: item.name || "Employee",
          email: item.email || "",
          phone: item.phone || "",
          role: item.role || "employee",
          designation: item.designation || "Field Staff",
          department: item.department || "Field Operations",
          team: item.team || "Dhaka North",
          status: item.status || (item.trackingActive ? "on_duty" : "active"),
          attendanceStatus: item.attendanceStatus || (item.status === "absent" ? "Absent" : "Present"),
          checkInTime: item.checkInTime || "--:--",
          checkOutTime: item.checkOutTime || "--:--",
          batteryLevel: item.batteryLevel ?? item.battery ?? item.location?.batteryLevel ?? null,
          location: {
            lat: Number(item.location?.lat ?? item.lat ?? 23.7925),
            lng: Number(item.location?.lng ?? item.lng ?? 90.4078),
            address: item.location?.address || item.address || "Live GPS Position",
            accuracy: item.location?.accuracy ?? item.accuracy ?? 12,
            speed: item.location?.speed ?? item.speed ?? 0,
            batteryLevel: item.location?.batteryLevel ?? item.batteryLevel ?? item.battery ?? null,
            updatedAt: item.location?.updatedAt || item.updatedAt || new Date().toISOString(),
          },
        }));
      }
    },
    updateEmployeeLiveLocation(state, action) {
      const p = action.payload || {};
      const targetId = p.employeeId || p.userId || p.id;
      const emp = state.employees.find(
        (e) => e.id === targetId || e.code === targetId
      );
      if (emp) {
        emp.location = {
          ...emp.location,
          lat: p.lat !== undefined ? Number(p.lat) : emp.location.lat,
          lng: p.lng !== undefined ? Number(p.lng) : emp.location.lng,
          accuracy: p.accuracy !== undefined ? Math.round(p.accuracy) : emp.location.accuracy,
          speed: p.speed !== undefined ? p.speed : emp.location.speed,
          batteryLevel:
            p.batteryLevel !== undefined && p.batteryLevel !== null
              ? p.batteryLevel
              : emp.location.batteryLevel,
          address: p.address || emp.location.address,
          updatedAt: p.updatedAt || p.timestamp || new Date().toISOString(),
        };
        if (p.batteryLevel !== undefined && p.batteryLevel !== null) {
          emp.batteryLevel = p.batteryLevel;
        }
        if (p.status) emp.status = p.status;
      }
    },
    updateEmployeeTrackingStatus(state, action) {
      const p = action.payload || {};
      const targetId = p.employeeId || p.userId || p.id;
      const emp = state.employees.find(
        (e) => e.id === targetId || e.code === targetId
      );
      if (emp) {
        if (p.status) {
          emp.status = p.status;
        } else if (typeof p.trackingActive === "boolean") {
          emp.status = p.trackingActive ? "on_duty" : "active";
        }
        if (p.attendanceStatus) emp.attendanceStatus = p.attendanceStatus;
        if (p.updatedAt || p.timestamp) {
          emp.location.updatedAt = p.updatedAt || p.timestamp;
        }
      }
    },
    simulateLiveMovementTick(state) {
      state.employees.forEach((emp) => {
        if (emp.status === "on_duty") {
          const dLat = (Math.random() - 0.5) * 0.0012;
          const dLng = (Math.random() - 0.5) * 0.0012;
          emp.location = {
            ...emp.location,
            lat: Number((emp.location.lat + dLat).toFixed(5)),
            lng: Number((emp.location.lng + dLng).toFixed(5)),
            accuracy: Math.max(
              5,
              Math.min(22, Math.round((emp.location.accuracy || 10) + (Math.random() - 0.5) * 3))
            ),
            updatedAt: new Date().toISOString(),
          };
        }
      });
    },
    recordEmployeeCheckIn(state, action) {
      const { employeeId, employeeName, team, timeLabel, locationLabel, accuracy } = action.payload;
      const today = new Date().toISOString().split("T")[0];
      const existing = state.attendance.find(
        (a) => a.employeeId === employeeId && a.date === today
      );
      if (existing) {
        existing.checkIn = timeLabel;
        existing.status = "On Duty";
        existing.location = locationLabel || existing.location;
        existing.gpsAccuracy = accuracy ? `${Math.round(accuracy)}m` : existing.gpsAccuracy;
        existing.verified = true;
      } else {
        state.attendance.unshift({
          id: `att-${Date.now()}`,
          employeeId,
          employeeName,
          team: team || "Dhaka North",
          date: today,
          checkIn: timeLabel,
          checkOut: "--:--",
          totalHours: "00h 01m",
          status: "On Duty",
          location: locationLabel || "GPS Verified Location",
          gpsAccuracy: accuracy ? `${Math.round(accuracy)}m` : "10m",
          verified: true,
        });
      }
      const emp = state.employees.find((e) => e.id === employeeId);
      if (emp) {
        emp.status = "on_duty";
        emp.attendanceStatus = "Present";
        emp.checkInTime = timeLabel;
      }
      state.notifications.unshift({
        id: `nt-${Date.now()}`,
        title: "Employee Checked In",
        message: `${employeeName} started duty at ${timeLabel} (${locationLabel || "GPS Verified"}).`,
        type: "checkin",
        time: "Just now",
        read: false,
        roleScope: ["admin", "manager", "employee"],
      });
    },
    recordEmployeeCheckOut(state, action) {
      const { employeeId, employeeName, timeLabel, totalHours } = action.payload;
      const today = new Date().toISOString().split("T")[0];
      const existing = state.attendance.find(
        (a) => a.employeeId === employeeId && a.date === today
      );
      if (existing) {
        existing.checkOut = timeLabel;
        existing.totalHours = totalHours || existing.totalHours;
        existing.status = "Completed";
      }
      const emp = state.employees.find((e) => e.id === employeeId);
      if (emp) {
        emp.status = "active";
        emp.checkOutTime = timeLabel;
      }
      state.notifications.unshift({
        id: `nt-${Date.now()}`,
        title: "Duty Check-Out Complete",
        message: `${employeeName} ended duty at ${timeLabel} (${totalHours || "Shift completed"}).`,
        type: "checkin",
        time: "Just now",
        read: false,
        roleScope: ["admin", "manager", "employee"],
      });
    },
    addFieldVisit(state, action) {
      const v = action.payload;
      state.fieldVisits.unshift({
        id: `fv-${Date.now()}`,
        employeeId: v.employeeId || `emp-${Date.now()}`,
        employeeName: v.employeeName,
        team: v.team || "Dhaka North",
        clientName: v.clientName,
        purpose: v.purpose,
        checkInTime:
          v.checkInTime ||
          new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        checkOutTime:
          v.status === "Completed"
            ? new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
            : "--:--",
        status: v.status || "In Progress",
        address: v.address || "GPS Captured Location",
        coords: v.coords || { lat: 23.7925, lng: 90.4078 },
        notes: v.notes || "",
      });
      state.notifications.unshift({
        id: `nt-${Date.now()}`,
        title: "New Field Visit Logged",
        message: `${v.employeeName} logged visit at ${v.clientName}.`,
        type: "visit",
        time: "Just now",
        read: false,
        roleScope: ["admin", "manager"],
      });
    },
    completeFieldVisit(state, action) {
      const visit = state.fieldVisits.find((v) => v.id === action.payload);
      if (visit) {
        visit.status = "Completed";
        visit.checkOutTime = new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    },
    markNotificationRead(state, action) {
      const nt = state.notifications.find((n) => n.id === action.payload);
      if (nt) nt.read = true;
    },
    markAllNotificationsRead(state) {
      state.notifications.forEach((n) => {
        n.read = true;
      });
    },
    updateSettings(state, action) {
      state.settings = { ...state.settings, ...action.payload };
    },
  },
});

export const {
  setLiveEmployees,
  updateEmployeeLiveLocation,
  updateEmployeeTrackingStatus,
  simulateLiveMovementTick,
  recordEmployeeCheckIn,
  recordEmployeeCheckOut,
  addFieldVisit,
  completeFieldVisit,
  markNotificationRead,
  markAllNotificationsRead,
  updateSettings,
} = appDataSlice.actions;

export default appDataSlice.reducer;
