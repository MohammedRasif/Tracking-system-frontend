import { createSlice } from "@reduxjs/toolkit";
import { DEMO_ACCOUNTS } from "@/lib/mockData";
import {
  clearNativeRefreshToken,
  getSyncStoredRefreshToken,
  saveNativeRefreshToken,
} from "@/services/platformAuth";

const STORAGE_KEY = "fieldtrack_auth_user_v1";
const RESET_STORAGE_KEY = "fieldtrack_pwd_reset_v1";
const DEMO_PWD_STORAGE_KEY = "fieldtrack_demo_pwds_v1";

const initialState = {
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  hydrated: false,
  passwordReset: {
    email: "",
    otpVerified: false,
    resetToken: null,
    otpRequestedAt: null,
  },
};

export function getDemoPasswords() {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(DEMO_PWD_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveDemoPassword(email, newPassword) {
  if (typeof window === "undefined") return;
  try {
    const map = getDemoPasswords();
    map[email.trim().toLowerCase()] = newPassword;
    window.localStorage.setItem(DEMO_PWD_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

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
              state.refreshToken = parsed.refreshToken || getSyncStoredRefreshToken();
              state.isAuthenticated = true;
            }
          }
          const rawReset = window.sessionStorage.getItem(RESET_STORAGE_KEY);
          if (rawReset) {
            const parsedReset = JSON.parse(rawReset);
            if (parsedReset && parsedReset.email) {
              state.passwordReset = {
                email: parsedReset.email,
                otpVerified: Boolean(parsedReset.otpVerified),
                resetToken: parsedReset.resetToken || null,
                otpRequestedAt: parsedReset.otpRequestedAt || null,
              };
            }
          }
        } catch {
          // ignore corrupted storage
        }
      }
      state.hydrated = true;
    },
    loginSuccess(state, action) {
      const { user, token, refreshToken } = action.payload;
      state.user = user;
      state.token = token || "demo-jwt-token";
      if (refreshToken) {
        state.refreshToken = refreshToken;
        saveNativeRefreshToken(refreshToken);
      }
      state.isAuthenticated = true;
      state.hydrated = true;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            user: state.user,
            token: state.token,
            refreshToken: state.refreshToken,
          })
        );
      }
    },
    setAuthTokens(state, action) {
      const { token, refreshToken } = action.payload || {};
      if (token) state.token = token;
      if (refreshToken) {
        state.refreshToken = refreshToken;
        saveNativeRefreshToken(refreshToken);
      }
      if (typeof window !== "undefined" && state.user) {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            user: state.user,
            token: state.token,
            refreshToken: state.refreshToken,
          })
        );
      }
    },
    switchDemoRole(state, action) {
      const role = action.payload;
      const found = DEMO_ACCOUNTS.find((a) => a.role === role);
      if (found) {
        const { password, ...safeUser } = found;
        state.user = safeUser;
        state.token = `demo-${role}-jwt-token`;
        state.refreshToken = null;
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
    setResetEmail(state, action) {
      const normalized = (action.payload || "").trim().toLowerCase();
      state.passwordReset = {
        email: normalized,
        otpVerified: false,
        resetToken: null,
        otpRequestedAt: Date.now(),
      };
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          RESET_STORAGE_KEY,
          JSON.stringify(state.passwordReset)
        );
      }
    },
    setResetOtpVerified(state, action) {
      const resetToken = action.payload?.resetToken || null;
      state.passwordReset.otpVerified = true;
      state.passwordReset.resetToken = resetToken;
      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          RESET_STORAGE_KEY,
          JSON.stringify(state.passwordReset)
        );
      }
    },
    clearPasswordReset(state) {
      state.passwordReset = {
        email: "",
        otpVerified: false,
        resetToken: null,
        otpRequestedAt: null,
      };
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(RESET_STORAGE_KEY);
      }
    },
    logout(state) {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      clearNativeRefreshToken();
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    },
  },
});

export const {
  hydrateAuth,
  loginSuccess,
  setAuthTokens,
  switchDemoRole,
  setResetEmail,
  setResetOtpVerified,
  clearPasswordReset,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
