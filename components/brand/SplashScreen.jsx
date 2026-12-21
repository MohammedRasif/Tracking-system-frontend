"use client";

import React, { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";

/**
 * 3-Second Animated Logo Splash Screen
 * Shows animated logo, tagline, and sleek bottom loading bar (no Skip text, no dots).
 */
export function SplashScreen({ durationMs = 3000, onComplete }) {
  const [phase, setPhase] = useState("loading"); // loading -> fading -> hidden

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setPhase("fading");
    }, Math.max(500, durationMs - 380));

    const finishTimer = setTimeout(() => {
      setPhase("hidden");
      if (onComplete) onComplete();
    }, durationMs);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [durationMs, onComplete]);

  if (phase === "hidden") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-between splash-pattern px-6 py-10 transition-opacity duration-400 ${
        phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Top subtle status badge */}
      <div className="w-full max-w-md flex items-center justify-center text-sm text-[#4B6356]">
        <span className="inline-flex items-center gap-2 font-semibold">
          <span className="h-2 w-2 rounded-full bg-[#2E8B3D] animate-pulse" />
          FieldTrack GPS
        </span>
      </div>

      {/* Center Animated Shield + Clock + Checkmark Logo */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div className="relative flex items-center justify-center">
          <span className="absolute h-36 w-36 rounded-full border-2 border-[#2E8B3D]/25 animate-halo-1" />
          <span className="absolute h-36 w-36 rounded-full border border-[#45B248]/20 animate-halo-2" />
          <div className="relative z-10 flex items-center justify-center p-4">
            <BrandLogo size={138} animated cutoutColor="#E9F2EB" />
          </div>
        </div>

        <div className="mt-10 text-center animate-fade-slide-up">
          <h1
            className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#14221A] leading-snug"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Attendance Made
            <br />
            Effortless
          </h1>
          <p className="mt-3 text-[15px] font-medium text-[#4B6356] max-w-xs mx-auto">
            Live employee GPS tracking, attendance &amp; field updates.
          </p>
        </div>
      </div>

      {/* Bottom 3-second sleek green loading bar only (no dots) */}
      <div className="w-full max-w-xs flex flex-col items-center gap-3">
        <div className="w-full h-2 rounded-full bg-[#1B5139]/14 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-[#1B5139] via-[#2E8B3D] to-[#76D632] animate-splash-bar" />
        </div>
        <p className="font-heading text-xs font-semibold tracking-wider uppercase text-[#4B6356]">
          Initializing Workspace...
        </p>
      </div>
    </div>
  );
}
