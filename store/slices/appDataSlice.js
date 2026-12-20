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
    updateEmployeeLiveLocation(state, action) {
      const { employeeId, lat, lng, accuracy, speedKmh, address, status } = action.payload;
      const emp = state.employees.find((e) => e.id === employeeId);
      if (emp) {
        emp.location = {
          ...emp.location,
          lat,
          lng,
          accuracy: accuracy ?? emp.location.accuracy,
          speedKmh: speedKmh ?? emp.location.speedKmh,
          address: address || emp.location.address,
          updatedAt: new Date().toISOString(),
        };
        if (status) emp.status = status;
      }
    },
    simulateLiveMovementTick(state) {
      state.employees.forEach((emp) => {
        if (emp.status === "on_duty") {
          const dLat = (Math.random() - 0.5) * 0.0014;
          const dLng = (Math.random() - 0.5) * 0.0014;
          emp.location = {
            ...emp.location,
            lat: Number((emp.location.lat + dLat).toFixed(5)),
            lng: Number((emp.location.lng + dLng).toFixed(5)),
            accuracy: Math.max(
              5,
              Math.min(24, Math.round(emp.location.accuracy + (Math.random() - 0.5) * 3))
            ),
            speedKmh: Math.max(
              0,
              Math.min(42, Math.round((emp.location.speedKmh || 12) + (Math.random() - 0.5) * 8))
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
        employeeId: v.employeeId,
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
  updateEmployeeLiveLocation,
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
