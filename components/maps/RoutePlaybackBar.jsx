"use client";

import React from "react";
import { Play, Pause, RotateCcw, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RoutePlaybackBar({
  routePoints = [],
  playback,
  compact = false,
}) {
  if (!playback.canPlay) {
    return null;
  }

  const currentIdx = Math.min(
    Math.floor(playback.progress),
    Math.max(0, routePoints.length - 1)
  );
  const currentPt = playback.playbackPosition || routePoints[currentIdx];

  return (
    <div className="rounded-md bg-gradient-to-r from-[#F2FAF4] to-white border border-[#1B5139]/15 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={playback.togglePlay}
            className="h-8 px-3 text-xs font-heading font-bold"
          >
            {playback.isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {compact ? "Replay" : "Play Route"}
              </>
            )}
          </Button>

          <button
            type="button"
            onClick={playback.resetPlayback}
            title="Restart route replay"
            className="h-8 w-8 rounded-md bg-white border border-[#1B5139]/15 text-[#1B5139] hover:bg-[#E7F4EA] flex items-center justify-center cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={playback.cycleSpeed}
            title="Change playback speed"
            className="h-8 px-2.5 rounded-md bg-white border border-[#1B5139]/15 text-xs font-heading font-bold text-[#1B5139] hover:bg-[#E7F4EA] cursor-pointer"
          >
            {playback.speed}x
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B5139] min-w-0">
          <Navigation className="h-3.5 w-3.5 shrink-0 text-[#2E8B3D]" />
          <span className="truncate max-w-[200px] sm:max-w-[300px]">
            {currentPt?.time || "—"} · {currentPt?.label || "Route"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-bold text-[#52675C] shrink-0">
          {routePoints[0]?.time || "Start"}
        </span>
        <input
          type="range"
          min={0}
          max={playback.maxIndex}
          step={0.02}
          value={playback.progress}
          onChange={(e) => playback.seekTo(e.target.value)}
          aria-label="Route playback timeline"
          className="w-full h-1.5 accent-[#1B5139] cursor-pointer"
        />
        <span className="text-[11px] font-bold text-[#52675C] shrink-0">
          {routePoints[routePoints.length - 1]?.time || "End"}
        </span>
      </div>
    </div>
  );
}
