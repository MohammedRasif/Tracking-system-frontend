import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { DEMO_ACCOUNTS } from "@/lib/mockData";
import {
  getDemoPasswords,
  logout,
  saveDemoPassword,
  setAuthTokens,
} from "@/store/slices/authSlice";
import {
  getNativeRefreshToken,
  isNativeCapacitorPlatform,
} from "@/services/platformAuth";

function resolveApiBaseUrl() {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (raw.endsWith("/api/v1") || raw.includes("/api/")) return raw;
  return `${raw}/api/v1`;
}

const API_BASE_URL = resolveApiBaseUrl();
const DEMO_OTP_CODE = "123456";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/api/v1",
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState()?.auth?.token;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    if (isNativeCapacitorPlatform()) {
      headers.set("x-client-platform", "mobile");
    }
    return headers;
  },
});

/**
 * Re-auth wrapper:
 * - On live Express backend, automatically refreshes expired 15-minute access tokens
 *   via POST /api/v1/auth/refresh (sending x-refresh-token header on native mobile
 *   or HttpOnly cookie on Web) and retries the original request transparently.
 * - Falls back cleanly to built-in demo data when NEXT_PUBLIC_API_BASE_URL is empty.
 */
const hybridBaseQuery = async (args, api, extraOptions) => {
  if (!API_BASE_URL) {
    const state = api.getState();
    const url = typeof args === "string" ? args : args.url;
    const body = typeof args === "string" ? {} : args.body || {};

    if (url === "/auth/login") {
      const email = (body.email || "").trim().toLowerCase();
      const matched = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email);
      if (!matched) {
        return {
          error: {
            status: 401,
            data: { message: "Invalid email or password. Contact Admin if you need an account." },
          },
        };
      }
      const overrides = getDemoPasswords();
      const expectedPassword = overrides[email] || matched.password;
      if (body.password !== expectedPassword) {
        return {
          error: {
            status: 401,
            data: { message: "Incorrect password. Use Forgot Password to reset it." },
          },
        };
      }
      const { password: _pw, ...safeUser } = matched;
      return {
        data: {
          success: true,
          user: safeUser,
          accessToken: `demo-${safeUser.role}-jwt-token`,
          refreshToken: isNativeCapacitorPlatform() ? `demo-${safeUser.role}-refresh-token` : undefined,
        },
      };
    }

    if (url === "/auth/forgot-password") {
      const email = (body.email || "").trim().toLowerCase();
      const exists = DEMO_ACCOUNTS.some((a) => a.email.toLowerCase() === email);
      if (!exists) {
        return {
          error: {
            status: 404,
            data: { message: "No employee account found with this email in the database." },
          },
        };
      }
      return {
        data: {
          success: true,
          message: "6-digit verification OTP sent to your email.",
          demoOtp: DEMO_OTP_CODE,
        },
      };
    }

    if (url === "/auth/verify-otp") {
      const email = (body.email || "").trim().toLowerCase();
      const otp = String(body.otp || "").trim();
      if (!email) {
        return {
          error: { status: 400, data: { message: "Reset session expired. Please enter your email again." } },
        };
      }
      if (otp !== DEMO_OTP_CODE) {
        return {
          error: { status: 400, data: { message: "Invalid OTP code. Please check your email (Demo OTP: 123456)." } },
        };
      }
      return {
        data: {
          success: true,
          verified: true,
          resetToken: `demo-reset-token-${Date.now()}`,
        },
      };
    }

    if (url === "/auth/reset-password") {
      const email = (body.email || "").trim().toLowerCase();
      const { resetToken, newPassword, confirmPassword } = body;
      if (!email || !resetToken) {
        return {
          error: { status: 401, data: { message: "Unauthorized reset session. Please verify OTP again." } },
        };
      }
      if (!newPassword || newPassword.length < 8) {
        return {
          error: { status: 400, data: { message: "Password must be at least 8 characters." } },
        };
      }
      if (newPassword !== confirmPassword) {
        return {
          error: { status: 400, data: { message: "Passwords do not match." } },
        };
      }
      saveDemoPassword(email, newPassword);
      return {
        data: {
          success: true,
          message: "Password updated successfully. Please sign in with your new password.",
        },
      };
    }

    if (url === "/attendance/active-session") {
      return {
        data: {
          trackingActive: Boolean(state.tracking.isOnDuty),
          checkInTime: state.tracking.checkInIso,
          tracking: { intervalSeconds: state.tracking.intervalSeconds || 30 },
        },
      };
    }

    if (url === "/attendance/check-in") {
      return {
        data: {
          success: true,
          trackingActive: true,
          tracking: { intervalSeconds: state.appData.settings?.gpsIntervalSeconds || 30 },
        },
      };
    }

    if (url === "/attendance/check-out") {
      return {
        data: {
          success: true,
          trackingActive: false,
        },
      };
    }

    if (url.startsWith("/locations/live")) {
      return { data: { data: state.appData.employees } };
    }

    if (url.startsWith("/locations/history/")) {
      const cleanPath = url.replace("/locations/history/", "");
      const [empId] = cleanPath.split("?");
      const route = state.appData.routeHistory[empId] || state.appData.routeHistory["emp-101"];
      return { data: route };
    }

    if (url.startsWith("/attendance")) return { data: { data: state.appData.attendance } };
    if (url.startsWith("/field-visits")) return { data: { data: state.appData.fieldVisits } };
    if (url.startsWith("/notifications")) return { data: { data: state.appData.notifications } };
    return { data: { success: true, mode: "demo" } };
  }

  let result = await rawBaseQuery(args, api, extraOptions);

  // Automatic 401 refresh interceptor (Web HttpOnly cookie + Native Capacitor x-refresh-token)
  const reqUrl = typeof args === "string" ? args : args.url || "";
  const isAuthPublicEndpoint =
    reqUrl.includes("/auth/login") ||
    reqUrl.includes("/auth/refresh") ||
    reqUrl.includes("/auth/forgot-password") ||
    reqUrl.includes("/auth/verify-otp") ||
    reqUrl.includes("/auth/reset-password");

  if (result.error && result.error.status === 401 && !isAuthPublicEndpoint) {
    const isNative = isNativeCapacitorPlatform();
    const storedRefresh =
      api.getState()?.auth?.refreshToken || (isNative ? await getNativeRefreshToken() : null);

    const refreshHeaders = {};
    if (isNative) {
      refreshHeaders["x-client-platform"] = "mobile";
      if (storedRefresh) {
        refreshHeaders["x-refresh-token"] = storedRefresh;
      }
    }

    const refreshResult = await rawBaseQuery(
      {
        url: "/auth/refresh",
        method: "POST",
        headers: refreshHeaders,
      },
      api,
      extraOptions
    );

    const newAccessToken =
      refreshResult?.data?.accessToken || refreshResult?.data?.token || null;
    const rotatedRefreshToken = refreshResult?.data?.refreshToken || null;

    if (newAccessToken) {
      api.dispatch(
        setAuthTokens({
          token: newAccessToken,
          refreshToken: rotatedRefreshToken || storedRefresh,
        })
      );
      // Retry original request with refreshed access token
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logout());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "fieldTrackApi",
  baseQuery: hybridBaseQuery,
  tagTypes: ["Auth", "Attendance", "Locations", "FieldVisits", "Notifications", "Settings"],
  endpoints: (builder) => ({
    // Auth & Password Recovery
    login: builder.mutation({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
        headers: isNativeCapacitorPlatform()
          ? { "x-client-platform": "mobile" }
          : undefined,
      }),
    }),
    forgotPassword: builder.mutation({
      query: ({ email }) => ({
        url: "/auth/forgot-password",
        method: "POST",
        body: { email },
      }),
    }),
    verifyOtp: builder.mutation({
      query: ({ email, otp }) => ({
        url: "/auth/verify-otp",
        method: "POST",
        body: { email, otp },
      }),
    }),
    resetPassword: builder.mutation({
      query: ({ email, resetToken, newPassword, confirmPassword }) => ({
        url: "/auth/reset-password",
        method: "POST",
        body: { email, resetToken, newPassword, confirmPassword },
      }),
    }),
    logoutApi: builder.mutation({
      query: () => ({
        url: "/auth/logout",
        method: "POST",
      }),
    }),
    getMe: builder.query({
      query: () => "/auth/me",
      providesTags: ["Auth"],
    }),

    // Active Session & Attendance Check-In / Check-Out
    getActiveSession: builder.query({
      query: () => "/attendance/active-session",
      providesTags: ["Attendance"],
    }),
    checkIn: builder.mutation({
      query: (body) => ({
        url: "/attendance/check-in",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Attendance", "Locations"],
    }),
    checkOut: builder.mutation({
      query: (body) => ({
        url: "/attendance/check-out",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Attendance", "Locations"],
    }),
    getAttendance: builder.query({
      query: () => "/attendance",
      providesTags: ["Attendance"],
    }),

    // Live GPS Tracking & Route History
    getLiveLocations: builder.query({
      query: () => "/locations/live",
      providesTags: ["Locations"],
    }),
    getLocationHistory: builder.query({
      query: ({ employeeId, date }) =>
        `/locations/history/${encodeURIComponent(employeeId)}?date=${encodeURIComponent(date)}`,
      providesTags: ["Locations"],
    }),
    postLocationPing: builder.mutation({
      query: (body) => ({
        url: "/locations/ping",
        method: "POST",
        body,
      }),
    }),
    syncOfflineLocations: builder.mutation({
      query: (points) => ({
        url: "/locations/batch-sync",
        method: "POST",
        body: { points },
      }),
      invalidatesTags: ["Locations"],
    }),

    // Field Visits
    getFieldVisits: builder.query({
      query: () => "/field-visits",
      providesTags: ["FieldVisits"],
    }),
  }),
});

export const {
  useLoginMutation,
  useForgotPasswordMutation,
  useVerifyOtpMutation,
  useResetPasswordMutation,
  useLogoutApiMutation,
  useGetMeQuery,
  useGetActiveSessionQuery,
  useLazyGetActiveSessionQuery,
  useCheckInMutation,
  useCheckOutMutation,
  useGetAttendanceQuery,
  useGetLiveLocationsQuery,
  useGetLocationHistoryQuery,
  usePostLocationPingMutation,
  useSyncOfflineLocationsMutation,
  useGetFieldVisitsQuery,
} = baseApi;
