import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { logout, setAuthTokens } from "@/store/slices/authSlice";
import {
  getNativeRefreshToken,
  isNativeCapacitorPlatform,
} from "@/services/platformAuth";

export function resolveApiBaseUrl() {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/+$/, "");
  if (!raw) return "";
  if (raw.endsWith("/api/v1") || raw.includes("/api/")) return raw;
  return `${raw}/api/v1`;
}

const API_BASE_URL = resolveApiBaseUrl();

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/api/v1",
  credentials: "include",
  cache: "no-store",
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
 * Strict Real-API Base Query (ZERO dummy data fallbacks):
 * - Fails cleanly with a clear configuration message if NEXT_PUBLIC_API_BASE_URL is not set.
 * - Automatically refreshes expired 15-minute access tokens on HTTP 401 via POST /auth/refresh
 *   (sending x-refresh-token + x-client-platform: mobile on Capacitor APK, or HttpOnly cookie on Web)
 *   and retries the original request seamlessly.
 */
const baseQueryWithReauth = async (args, api, extraOptions) => {
  if (!API_BASE_URL) {
    return {
      error: {
        status: "CONFIG_ERROR",
        data: {
          message:
            "Backend API URL is not configured. Set NEXT_PUBLIC_API_BASE_URL in environment variables.",
        },
      },
    };
  }

  let result = await rawBaseQuery(args, api, extraOptions);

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
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      api.dispatch(logout());
    }
  }

  return result;
};

export const baseApi = createApi({
  reducerPath: "fieldTrackApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    "Auth",
    "Overview",
    "Attendance",
    "Locations",
    "FieldVisits",
    "Notifications",
    "Settings",
  ],
  endpoints: (builder) => ({
    // Authentication & Password Recovery (No public register)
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

    // Dashboard Overview
    getDashboardOverview: builder.query({
      query: () => "/dashboard/overview",
      providesTags: ["Overview", "Attendance", "Locations"],
    }),

    // Attendance & Active Duty Session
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
      invalidatesTags: ["Attendance", "Locations", "Overview"],
    }),
    checkOut: builder.mutation({
      query: (body) => ({
        url: "/attendance/check-out",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Attendance", "Locations", "Overview"],
    }),
    getAttendance: builder.query({
      query: (search = "") =>
        search ? `/attendance?search=${encodeURIComponent(search)}` : "/attendance",
      providesTags: ["Attendance"],
    }),
    getMyAttendance: builder.query({
      query: () => "/attendance/my",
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
    getMyLocationHistory: builder.query({
      query: (date) =>
        date
          ? `/locations/history/me?date=${encodeURIComponent(date)}`
          : "/locations/history/me",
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
    createFieldVisit: builder.mutation({
      query: (body) => ({
        url: "/field-visits",
        method: "POST",
        body,
      }),
      invalidatesTags: ["FieldVisits", "Notifications"],
    }),
    completeFieldVisit: builder.mutation({
      query: (id) => ({
        url: `/field-visits/${encodeURIComponent(id)}/complete`,
        method: "PATCH",
        body: {},
      }),
      invalidatesTags: ["FieldVisits"],
    }),

    // Notifications
    getNotifications: builder.query({
      query: () => "/notifications",
      providesTags: ["Notifications"],
    }),
    markNotificationReadApi: builder.mutation({
      query: (id) => ({
        url: `/notifications/${encodeURIComponent(id)}/read`,
        method: "PATCH",
        body: {},
      }),
      invalidatesTags: ["Notifications"],
    }),
    markAllNotificationsReadApi: builder.mutation({
      query: () => ({
        url: "/notifications/read-all",
        method: "PATCH",
        body: {},
      }),
      invalidatesTags: ["Notifications"],
    }),

    // Settings (Admin only)
    getSettings: builder.query({
      query: () => "/settings",
      providesTags: ["Settings"],
    }),
    updateSettingsApi: builder.mutation({
      query: (body) => ({
        url: "/settings",
        method: "PUT",
        body,
      }),
      invalidatesTags: ["Settings"],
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
  useGetDashboardOverviewQuery,
  useGetActiveSessionQuery,
  useLazyGetActiveSessionQuery,
  useCheckInMutation,
  useCheckOutMutation,
  useGetAttendanceQuery,
  useGetMyAttendanceQuery,
  useGetLiveLocationsQuery,
  useGetLocationHistoryQuery,
  useGetMyLocationHistoryQuery,
  usePostLocationPingMutation,
  useSyncOfflineLocationsMutation,
  useGetFieldVisitsQuery,
  useCreateFieldVisitMutation,
  useCompleteFieldVisitMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadApiMutation,
  useMarkAllNotificationsReadApiMutation,
  useGetSettingsQuery,
  useUpdateSettingsApiMutation,
} = baseApi;
