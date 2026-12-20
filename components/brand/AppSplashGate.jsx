"use client";

import React, { useState } from "react";
import { SplashScreen } from "./SplashScreen";

/**
 * Plays the 3-second animated logo splash screen whenever the web app or installed PWA opens.
 */
export function AppSplashGate({ children }) {
  const [splashDone, setSplashDone] = useState(false);

  return (
    <>
      {!splashDone && (
        <SplashScreen durationMs={3000} onComplete={() => setSplashDone(true)} />
      )}
      <div className={splashDone ? "opacity-100 transition-opacity duration-300" : "opacity-0"}>
        {children}
      </div>
    </>
  );
}
