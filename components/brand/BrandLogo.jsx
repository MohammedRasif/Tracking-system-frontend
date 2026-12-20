"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Exact Shield + Clock + Checkmark Brand Logo inspired by the user's reference image.
 * Supports static rendering (sidebar, headers, badges) and 3-second choreographed animation (splash screen).
 */
export function BrandLogo({
  size = 48,
  animated = false,
  className = "",
  cutoutColor = "#EBF2EC",
}) {
  const uid = useId().replace(/:/g, "");
  const shieldGradId = `ft-shield-${uid}`;
  const checkGradId = `ft-check-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="64 60 396 400"
      width={size}
      height={size}
      className={cn("select-none shrink-0", className)}
      aria-label="FieldTrack Logo"
    >
      <defs>
        <linearGradient id={shieldGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1B5F35" />
          <stop offset="55%" stopColor="#2F8E3E" />
          <stop offset="100%" stopColor="#46AE46" />
        </linearGradient>
        <linearGradient id={checkGradId} x1="0%" y1="30%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4EBE4A" />
          <stop offset="55%" stopColor="#2E8F3E" />
          <stop offset="100%" stopColor="#1B5B35" />
        </linearGradient>
      </defs>

      <g className={animated ? "animate-shield-pop" : ""}>
        {/* Main Shield */}
        <path
          d="M256 74 C318 74 376 90 406 102 L406 238 C406 342 338 410 256 444 C174 410 106 342 106 238 L106 102 C136 90 194 74 256 74 Z"
          fill={`url(#${shieldGradId})`}
        />
        {/* Subtle inner rim */}
        <path
          d="M256 94 C308 94 358 107 384 117 L384 236 C384 326 326 385 256 416 C186 385 128 326 128 236 L128 117 C154 107 204 94 256 94 Z"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="4"
        />

        {/* Clock Face */}
        <g className={animated ? "animate-clock-pop" : ""}>
          <circle cx="256" cy="212" r="82" fill="#FFFFFF" />
          {/* Clock Hour Ticks */}
          <g stroke="#1B5139" strokeLinecap="round">
            <line x1="256" y1="142" x2="256" y2="156" strokeWidth="6" />
            <line x1="326" y1="212" x2="312" y2="212" strokeWidth="6" />
            <line x1="186" y1="212" x2="200" y2="212" strokeWidth="6" />
            <line x1="291" y1="152" x2="284" y2="164" strokeWidth="4" strokeOpacity="0.6" />
            <line x1="316" y1="177" x2="304" y2="184" strokeWidth="4" strokeOpacity="0.6" />
            <line x1="221" y1="152" x2="228" y2="164" strokeWidth="4" strokeOpacity="0.6" />
            <line x1="196" y1="177" x2="208" y2="184" strokeWidth="4" strokeOpacity="0.6" />
          </g>
        </g>

        {/* Clock Hands */}
        <line
          x1="256"
          y1="212"
          x2="224"
          y2="182"
          stroke="#1B5139"
          strokeWidth="11"
          strokeLinecap="round"
          className={animated ? "animate-hand-hour" : ""}
        />
        <line
          x1="256"
          y1="212"
          x2="296"
          y2="176"
          stroke="#2E8B3D"
          strokeWidth="9"
          strokeLinecap="round"
          className={animated ? "animate-hand-min" : ""}
        />
        <circle cx="256" cy="212" r="9" fill="#1B5139" />

        {/* Checkmark Cutout + Green Swoop */}
        <g className={animated ? "animate-check-reveal" : ""}>
          <path
            d="M84 214 L242 326 L448 122 L430 158 L244 378 L88 250 Z"
            fill={cutoutColor}
          />
          <path
            d="M94 226 L242 332 L440 128 L246 364 Z"
            fill={`url(#${checkGradId})`}
          />
        </g>
      </g>
    </svg>
  );
}
