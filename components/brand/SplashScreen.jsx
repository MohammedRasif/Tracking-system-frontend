"use client";

import React, { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";

/**
 * 3-Second Animated Logo Splash Screen
 * Plays when the app opens, faithfully echoing the reference Screen 1 visual aesthetic.
 */
export function SplashScreen({ durationMs = 3000, onComplete }) {
  const [phase, setPhase] = useState("loading"); // loading -> fading -> hidden
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const dotTimer = setInterval(() => {
      setActiveDot((prev) => (prev + 1) % 4);
    }, 650);

    const fadeTimer = setTimeout(() => {
      setPhase("fading");
    }, Math.max(500, durationMs - 380));

    const finishTimer = setTimeout(() => {
      setPhase("hidden");
      if (onComplete) onComplete();
    }, durationMs);

    return () => {
      clearInterval(dotTimer);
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
      {/* Top subtle status bar / skip */}
      <div className="w-full max-w-md flex items-center justify-between text-xs text-[#5E7066]">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <span className="h-2 w-2 rounded-full bg-[#2E8B3D] animate-pulse" />
          FieldTrack GPS
        </span>
        <button
          type="button"
          onClick={() => {
            setPhase("hidden");
            if (onComplete) onComplete();
          }}
          className="text-xs font-medium text-[#1B5139]/70 hover:text-[#1B5139] transition-colors px-2.5 py-1 rounded-md hover:bg-white/60 cursor-pointer"
        >
          Skip
        </button>
      </div>

      {/* Center Animated Shield + Clock + Checkmark Logo */}
      <div className="flex flex-col items-center justify-center my-auto">
        <div className="relative flex items-center justify-center">
          {/* Animated pulse halos */}
          <span className="absolute h-36 w-36 rounded-full border-2 border-[#2E8B3D]/25 animate-halo-1" />
          <span className="absolute h-36 w-36 rounded-full border border-[#45B248]/20 animate-halo-2" />
          <div className="relative z-10 flex items-center justify-center p-4">
            <BrandLogo size={136} animated cutoutColor="#EBF2EC" />
          </div>
        </div>

        <div className="mt-10 text-center animate-fade-slide-up">
          <h1
            className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#16231C] leading-snug"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Attendance Made
            <br />
            Effortless
          </h1>
          <p className="mt-3 text-sm text-[#5E7066] max-w-xs mx-auto">
            Live employee GPS tracking, attendance &amp; field updates.
          </p>
        </div>
      </div>

      {/* Bottom 3-second progress dots + sleek green progress bar */}
      <div className="w-full max-w-xs flex flex-col items-center gap-4">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeDot === idx ? "w-6 bg-[#1B5139]" : "w-2 bg-[#1B5139]/25"
              }`}
            />
          ))}
        </div>

        <div className="w-full h-1.5 rounded-full bg-[#1B5139]/12 overflow-hidden">
          <div className="h-full rounded-full bg-[#1B5139] animate-splash-bar" />
        </div>
        <p className="text-[11px] font-medium tracking-wide uppercase text-[#5E7066]">
          Initializing Workspace...
        </p>
      </div>
    </div>
  );
}
