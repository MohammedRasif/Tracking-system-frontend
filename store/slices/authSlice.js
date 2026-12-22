import { createSlice } from "@reduxjs/toolkit";
import {
  clearStoredAuthSession,
  getSyncStoredAccessToken,
  getSyncStoredRefreshToken,
  saveAuthSession,
} from "@/services/platformAuth";

const STORAGE_KEY = "fieldtrack_auth_user_v1";
const RESET_STORAGE_KEY = "fieldtrack_pwd_reset_v1";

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
            const resolvedToken = parsed?.token || getSyncStoredAccessToken();
            if (parsed && parsed.user && parsed.user.role && resolvedToken) {
              state.user = {
                ...parsed.user,
                role: String(parsed.user.role).trim().toLowerCase(),
              };
              state.token = resolvedToken;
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
    hydrateFromNativePreferences(state, action) {
      const { user, token, refreshToken } = action.payload || {};
      if (user && user.role && token) {
        state.user = { ...user, role: String(user.role).trim().toLowerCase() };
        state.token = token;
        if (refreshToken) state.refreshToken = refreshToken;
        state.isAuthenticated = true;
      }
      state.hydrated = true;
    },
    loginSuccess(state, action) {
      const { user, token, refreshToken } = action.payload;
      state.user = user
        ? { ...user, role: String(user.role || "").trim().toLowerCase() }
        : null;
      state.token = token;
      state.refreshToken = refreshToken || state.refreshToken || null;
      state.isAuthenticated = true;
      state.hydrated = true;
      saveAuthSession({
        user: state.user,
        accessToken: state.token,
        refreshToken: state.refreshToken,
      });
    },
    setAuthTokens(state, action) {
      const { token, refreshToken } = action.payload || {};
      if (token) state.token = token;
      if (refreshToken) state.refreshToken = refreshToken;
      saveAuthSession({
        user: state.user,
        accessToken: state.token,
        refreshToken: state.refreshToken,
      });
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
      clearStoredAuthSession();
    },
  },
});

export const {
  hydrateAuth,
  hydrateFromNativePreferences,
  loginSuccess,
  setAuthTokens,
  setResetEmail,
  setResetOtpVerified,
  clearPasswordReset,
  logout,
} = authSlice.actions;

export default authSlice.reducer;
