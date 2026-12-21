"use client";

import React, { useMemo, useState } from "react";
import {
  GoogleMap,
  Marker,
  Polyline,
  Circle,
  InfoWindow,
  useJsApiLoader,
} from "@react-google-maps/api";
import { ZoomIn, ZoomOut, LocateFixed, Radio, MapPin } from "lucide-react";
import { cn, getInitials } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

const BOUNDS = {
  minLat: 23.72,
  maxLat: 23.885,
  minLng: 90.355,
  maxLng: 90.44,
};

const LANDMARKS = [
  { name: "Uttara", lat: 23.872, lng: 90.398 },
  { name: "Mirpur 10", lat: 23.808, lng: 90.369 },
  { name: "Banani", lat: 23.794, lng: 90.405 },
  { name: "Gulshan", lat: 23.784, lng: 90.418 },
  { name: "Badda", lat: 23.775, lng: 90.428 },
  { name: "Tejgaon", lat: 23.762, lng: 90.393 },
  { name: "Dhanmondi", lat: 23.746, lng: 90.374 },
  { name: "Motijheel", lat: 23.733, lng: 90.417 },
];

function projectPoint(lat, lng) {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * 100;
  const y = (1 - (lat - BOUNDS.minLat) / (BOUNDS.maxLat - BOUNDS.minLat)) * 100;
  return {
    x: Math.max(6, Math.min(94, x)),
    y: Math.max(8, Math.min(92, y)),
  };
}

function RealGoogleMapView({
  employees,
  selectedId,
  onSelectEmployee,
  routePoints,
  activeStopIndex,
  heightClass,
}) {
  const { isLoaded } = useJsApiLoader({
    id: "fieldtrack-google-map",
    googleMapsApiKey: GOOGLE_MAPS_KEY,
  });

  const center = useMemo(() => {
    if (routePoints && routePoints.length > 0) {
      const target = routePoints[activeStopIndex] || routePoints[0];
      return { lat: target.lat, lng: target.lng };
    }
    const sel = employees.find((e) => e.id === selectedId);
    if (sel?.location) return { lat: sel.location.lat, lng: sel.location.lng };
    return { lat: 23.784, lng: 90.406 };
  }, [employees, selectedId, routePoints, activeStopIndex]);

  if (!isLoaded) {
    return (
      <div
        className={cn(
          "w-full rounded-md bg-[#EBF2EC] flex items-center justify-center text-sm text-[#1B5139]",
          heightClass
        )}
      >
        Loading Google Maps...
      </div>
    );
  }

  const selectedEmp = employees.find((e) => e.id === selectedId);

  return (
    <div className={cn("w-full rounded-md overflow-hidden border border-[#1B5139]/15", heightClass)}>
      <GoogleMap
        mapContainerStyle={{ width: "100%", height: "100%" }}
        center={center}
        zoom={routePoints?.length ? 14 : 12}
        options={{
          streetViewControl: false,
          mapTypeControl: false,
          fullscreenControl: true,
        }}
      >
        {routePoints && routePoints.length > 0 && (
          <>
            <Polyline
              path={routePoints.map((p) => ({ lat: p.lat, lng: p.lng }))}
              options={{
                strokeColor: "#1B5139",
                strokeOpacity: 0.9,
                strokeWeight: 4,
              }}
            />
            {routePoints.map((pt, idx) => (
              <Marker
                key={`${pt.time}-${idx}`}
                position={{ lat: pt.lat, lng: pt.lng }}
                label={`${idx + 1}`}
                title={`${pt.time} — ${pt.label}`}
              />
            ))}
          </>
        )}

        {employees.map((emp) => (
          <React.Fragment key={emp.id}>
            <Marker
              position={{ lat: emp.location.lat, lng: emp.location.lng }}
              onClick={() => onSelectEmployee?.(emp.id)}
              title={`${emp.name} (${emp.status})`}
            />
            {selectedId === emp.id && (
              <Circle
                center={{ lat: emp.location.lat, lng: emp.location.lng }}
                radius={90}
                options={{
                  fillColor: "#2E8B3D",
                  fillOpacity: 0.16,
                  strokeColor: "#1B5139",
                  strokeOpacity: 0.45,
                  strokeWeight: 1.5,
                }}
              />
            )}
          </React.Fragment>
        ))}

        {selectedEmp && (
          <InfoWindow
            position={{
              lat: selectedEmp.location.lat,
              lng: selectedEmp.location.lng,
            }}
            onCloseClick={() => onSelectEmployee?.(null)}
          >
            <div className="text-sm text-[#14221A] p-1">
              <p className="font-bold">{selectedEmp.name}</p>
              <p className="text-xs text-[#52675C]">{selectedEmp.designation}</p>
              <p className="text-xs mt-1">{selectedEmp.location.address}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export function LiveMapCanvas({
  employees = [],
  selectedId = null,
  onSelectEmployee,
  routePoints = [],
  activeStopIndex = null,
  heightClass = "h-[460px]",
  compact = false,
}) {
  const [zoom, setZoom] = useState(1);

  if (GOOGLE_MAPS_KEY) {
    return (
      <RealGoogleMapView
        employees={employees}
        selectedId={selectedId}
        onSelectEmployee={onSelectEmployee}
        routePoints={routePoints}
        activeStopIndex={activeStopIndex}
        heightClass={heightClass}
      />
    );
  }

  const selectedEmp = employees.find((e) => e.id === selectedId);
  const projectedRoute = routePoints.map((pt, idx) => ({
    ...pt,
    idx,
    ...projectPoint(pt.lat, pt.lng),
  }));

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-md border border-[#1B5139]/15 bg-[#E9F1EA] select-none shadow-[inset_0_2px_10px_rgba(27,81,57,0.06)]",
        heightClass
      )}
    >
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{ transform: `scale(${zoom})`, transformOrigin: "50% 50%" }}
      >
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <pattern id="mapGrid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="#1B5139"
                strokeOpacity="0.06"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="1000" height="600" fill="#EAF2EB" />
          <rect width="1000" height="600" fill="url(#mapGrid)" />

          <path d="M 640 210 Q 720 190 760 265 Q 720 330 620 315 Z" fill="#CFE6D4" opacity="0.7" />
          <path d="M 180 370 Q 250 350 295 420 Q 245 480 155 445 Z" fill="#D4E8DA" opacity="0.75" />
          <path d="M 380 80 Q 470 70 530 130 Q 475 180 390 155 Z" fill="#D7EBDC" opacity="0.65" />
          <path
            d="M 540 245 C 610 250 660 310 735 305 C 790 302 820 345 775 375 C 705 395 625 360 555 320 Z"
            fill="#C7E4EC"
            opacity="0.75"
          />

          <g stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M 480 0 L 505 230 L 520 420 L 660 600" strokeWidth="10" />
            <path d="M 100 180 L 495 230 L 890 250" strokeWidth="8" />
            <path d="M 180 420 L 515 390 L 880 455" strokeWidth="8" />
            <path d="M 280 0 L 295 320 L 235 600" strokeWidth="7" />
            <path d="M 710 0 L 690 270 L 755 600" strokeWidth="7" />
          </g>
          <g stroke="#B8D2BE" strokeLinecap="round" fill="none" strokeDasharray="4 6">
            <path d="M 480 0 L 505 230 L 520 420 L 660 600" strokeWidth="1.5" />
            <path d="M 100 180 L 495 230 L 890 250" strokeWidth="1.5" />
          </g>

          {projectedRoute.length > 1 && (
            <>
              <polyline
                fill="none"
                stroke="#1B5139"
                strokeOpacity="0.2"
                strokeWidth="12"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={projectedRoute
                  .map((p) => `${(p.x / 100) * 1000},${(p.y / 100) * 600}`)
                  .join(" ")}
              />
              <polyline
                fill="none"
                stroke="#1B5139"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="10 6"
                points={projectedRoute
                  .map((p) => `${(p.x / 100) * 1000},${(p.y / 100) * 600}`)
                  .join(" ")}
              />
            </>
          )}
        </svg>

        {LANDMARKS.map((lm) => {
          const pos = projectPoint(lm.lat, lm.lng);
          return (
            <div
              key={lm.name}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-[11px] font-semibold uppercase tracking-wider text-[#1B5139]/50 bg-white/55 px-2 py-0.5 rounded-md"
            >
              {lm.name}
            </div>
          );
        })}

        {projectedRoute.map((pt, idx) => {
          const isActive = activeStopIndex === idx;
          return (
            <div
              key={`${pt.time}-${idx}`}
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <div
                className={cn(
                  "flex items-center justify-center rounded-full border-2 border-white font-bold shadow-md transition-all",
                  isActive
                    ? "h-8 w-8 bg-[#2E8B3D] text-white text-xs scale-115 ring-4 ring-[#2E8B3D]/30"
                    : "h-6 w-6 bg-[#1B5139] text-white text-[11px]"
                )}
                title={`${pt.time} — ${pt.label}`}
              >
                {idx + 1}
              </div>
              {!compact && isActive && (
                <div className="absolute left-1/2 -top-11 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#14221A] text-white px-3 py-1.5 text-xs shadow-lg">
                  <span className="font-semibold">{pt.time}</span> · {pt.label}
                </div>
              )}
            </div>
          );
        })}

        {employees.map((emp) => {
          const pos = projectPoint(emp.location.lat, emp.location.lng);
          const isSelected = selectedId === emp.id;
          const isOnDuty = emp.status === "on_duty";
          const markerTone = isOnDuty
            ? "bg-[#1B5139] text-white"
            : emp.status === "active"
            ? "bg-[#2E8B3D] text-white"
            : "bg-slate-400 text-white";

          return (
            <button
              key={emp.id}
              type="button"
              onClick={() => onSelectEmployee?.(emp.id)}
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 z-30 focus:outline-none cursor-pointer transition-all duration-700"
            >
              {isOnDuty && (
                <span className="absolute -inset-2.5 rounded-full bg-[#45B248]/25 animate-ping" />
              )}
              {isSelected && (
                <span className="absolute -inset-4 rounded-full border-2 border-[#1B5139]/45 bg-[#2E8B3D]/12" />
              )}

              <div
                className={cn(
                  "relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-xs font-bold shadow-lg transition-transform group-hover:scale-110",
                  markerTone,
                  isSelected && "scale-115 ring-4 ring-[#1B5139]/25"
                )}
              >
                {getInitials(emp.name)}
              </div>

              {!compact && (
                <div
                  className={cn(
                    "mt-1 rounded-md px-2 py-0.5 text-xs font-semibold whitespace-nowrap shadow-xs border transition-colors",
                    isSelected
                      ? "bg-[#1B5139] text-white border-[#1B5139]"
                      : "bg-white/95 text-[#14221A] border-[#1B5139]/15"
                  )}
                >
                  {emp.name.split(" ")[0]}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Top Left Status */}
      <div className="absolute top-3 left-3 z-40">
        <div className="inline-flex items-center gap-2 rounded-md bg-white/95 backdrop-blur-xs border border-[#1B5139]/15 px-3 py-1.5 text-sm font-semibold text-[#14221A] shadow-xs">
          <Radio className="h-4 w-4 text-[#2E8B3D] animate-pulse" />
          Live GPS Map
        </div>
      </div>

      {/* Top Right Zoom Controls */}
      {!compact && (
        <div className="absolute top-3 right-3 z-40 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="h-9 w-9 rounded-md bg-white/95 hover:bg-white text-[#1B5139] border border-[#1B5139]/15 shadow-xs flex items-center justify-center cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="h-9 w-9 rounded-md bg-white/95 hover:bg-white text-[#1B5139] border border-[#1B5139]/15 shadow-xs flex items-center justify-center cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="h-9 w-9 rounded-md bg-white/95 hover:bg-white text-[#1B5139] border border-[#1B5139]/15 shadow-xs flex items-center justify-center cursor-pointer"
            aria-label="Reset zoom"
          >
            <LocateFixed className="h-4.5 w-4.5" />
          </button>
        </div>
      )}

      {/* Clean Selected Employee Card (no removed telemetry strip) */}
      {selectedEmp && !compact && (
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 z-40 rounded-md bg-gradient-to-br from-white via-white to-[#EEF7F0] border border-[#1B5139]/20 border-l-4 border-l-[#1B5139] p-4 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-heading text-base font-bold text-[#14221A]">{selectedEmp.name}</p>
              <p className="text-sm text-[#52675C]">{selectedEmp.designation}</p>
            </div>
            <Badge variant={selectedEmp.status === "on_duty" ? "success" : "secondary"}>
              {selectedEmp.status === "on_duty" ? "On Duty" : selectedEmp.attendanceStatus}
            </Badge>
          </div>
          <p className="mt-2.5 flex items-center gap-2 text-sm text-[#2A4235]">
            <MapPin className="h-4 w-4 text-[#1B5139] shrink-0" />
            <span className="truncate">{selectedEmp.location.address}</span>
          </p>
        </div>
      )}
    </div>
  );
}
