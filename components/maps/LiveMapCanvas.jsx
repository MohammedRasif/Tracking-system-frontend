"use client";

import React from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";

/**
 * Strictly client-side Leaflet Map Wrapper (ssr: false)
 * Prevents Next.js SSR "window is not defined" errors and uses 100% free map tiles
 * (CartoDB Voyager Street, OpenStreetMap, and Esri World Imagery Satellite).
 */
const LeafletMapCore = dynamic(() => import("./LeafletMapCore"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[240px] rounded-md bg-gradient-to-br from-[#EAF4EC] to-[#DCECE0] border border-[#1B5139]/15 flex items-center justify-center text-sm font-semibold text-[#1B5139]">
      Loading interactive map...
    </div>
  ),
});

export function LiveMapCanvas(props) {
  return (
    <div className={cn("w-full", props.heightClass || "h-[460px]")}>
      <LeafletMapCore {...props} heightClass="h-full" />
    </div>
  );
}
