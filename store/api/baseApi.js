import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { DEMO_ACCOUNTS } from "@/lib/mockData";
import { getDemoPasswords, saveDemoPassword } from "@/store/slices/authSlice";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";
const DEMO_OTP_CODE = "123456";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/api",
  credentials: "include",
  prepareHeaders: (headers, { getState }) => {
    const token = getState()?.auth?.token;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

/**
 * Hybrid Base Query:
 * - Calls real Express.js REST API whenever NEXT_PUBLIC_API_BASE_URL is configured.
 * - Seamlessly runs built-in demo handlers when running frontend-only without backend.
 */
const hybridBaseQuery = async (args, api, extraOptions) => {
  if (!API_BASE_URL) {
    const state = api.getState();
    const url = typeof args === "string" ? args : args.url;
    const body = typeof args === "string" ? {} : args.body || {};

    // Demo Auth: Login (pre-registered emails only — no public registration)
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
        },
      };
    }

    // Demo Auth: Step 1 — Forgot Password (send OTP)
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

    // Demo Auth: Step 2 — Verify OTP (email from store + otp)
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

    // Demo Auth: Step 3 — Reset Password (updates password & clears reset session)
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

    if (url.startsWith("/attendance")) return { data: state.appData.attendance };
    if (url.startsWith("/field-visits")) return { data: state.appData.fieldVisits };
    if (url.startsWith("/notifications")) return { data: state.appData.notifications };
    return { data: { ok: true, mode: "demo" } };
  }

  return rawBaseQuery(args, api, extraOptions);
};

export const baseApi = createApi({
  reducerPath: "fieldTrackApi",
  baseQuery: hybridBaseQuery,
  tagTypes: ["Auth", "Attendance", "Locations", "FieldVisits", "Notifications", "Settings"],
  endpoints: (builder) => ({
    // Auth & Password Recovery (No public register endpoint)
    login: builder.mutation({
      query: (body) => ({
        url: "/auth/login",
        method: "POST",
        body,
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

    // Core Tracking & Field Endpoints
    getAttendance: builder.query({
      query: () => "/attendance",
      providesTags: ["Attendance"],
    }),
    getFieldVisits: builder.query({
      query: () => "/field-visits",
      providesTags: ["FieldVisits"],
    }),
    postLocationPing: builder.mutation({
      query: (body) => ({
        url: "/locations/ping",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Locations"],
    }),
    syncOfflineLocations: builder.mutation({
      query: (points) => ({
        url: "/locations/batch-sync",
        method: "POST",
        body: { points },
      }),
      invalidatesTags: ["Locations"],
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
  useGetAttendanceQuery,
  useGetFieldVisitsQuery,
  usePostLocationPingMutation,
  useSyncOfflineLocationsMutation,
} = baseApi;
