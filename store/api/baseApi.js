import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL || "/api",
  prepareHeaders: (headers, { getState }) => {
    const token = getState()?.auth?.token;
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return headers;
  },
});

const hybridBaseQuery = async (args, api, extraOptions) => {
  if (!API_BASE_URL) {
    const state = api.getState();
    const url = typeof args === "string" ? args : args.url;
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
  tagTypes: ["Attendance", "Locations", "FieldVisits", "Notifications", "Settings"],
  endpoints: (builder) => ({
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
  useGetAttendanceQuery,
  useGetFieldVisitsQuery,
  usePostLocationPingMutation,
  useSyncOfflineLocationsMutation,
} = baseApi;
