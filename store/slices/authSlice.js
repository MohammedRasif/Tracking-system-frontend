import { createSlice } from "@reduxjs/toolkit";
import { DEMO_ACCOUNTS } from "@/lib/mockData";

const STORAGE_KEY = "fieldtrack_auth_user_v1";

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  hydrated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrateAuth(state) {
      if (typeof window !== "undefined") {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.user && parsed.user.role) {
              state.user = parsed.user;
              state.token = parsed.token || "demo-jwt-token";
              state.isAuthenticated = true;
            }
          }
        } catch {
          // ignore corrupted local storage
        }
      }
      state.hydrated = true;
    },
    loginSuccess(state, action) {
      const { user, token } = action.payload;
      state.user = user;
      state.token = token || "demo-jwt-token";
      state.isAuthenticated = true;
      state.hydrated = true;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ user: state.user, token: state.token })
        );
      }
    },
    switchDemoRole(state, action) {
      const role = action.payload; // 'admin' | 'manager' | 'employee'
      const found = DEMO_ACCOUNTS.find((a) => a.role === role);
      if (found) {
        const { password, ...safeUser } = found;
        state.user = safeUser;
        state.token = `demo-${role}-jwt-token`;
        state.isAuthenticated = true;
        state.hydrated = true;
        if (typeof window !== "undefined") {
          window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ user: safeUser, token: state.token })
          );
        }
      }
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    },
  },
});

export const { hydrateAuth, loginSuccess, switchDemoRole, logout } = authSlice.actions;
export default authSlice.reducer;
