import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import authReducer from "./slices/authSlice";
import trackingReducer from "./slices/trackingSlice";
import appDataReducer from "./slices/appDataSlice";
import { baseApi } from "./api/baseApi";

export function makeStore() {
  return configureStore({
    reducer: {
      auth: authReducer,
      tracking: trackingReducer,
      appData: appDataReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }).concat(baseApi.middleware),
  });
}

export const store = makeStore();

// Enables RTK Query refetchOnFocus & refetchOnReconnect across all tabs/devices
setupListeners(store.dispatch);
