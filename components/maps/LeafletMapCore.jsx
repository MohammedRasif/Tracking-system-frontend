"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Circle,
  useMap,
} from "react-leaflet";
import { Layers, LocateFixed, Radio } from "lucide-react";
import { snapRouteToRoads } from "@/services/roadRouting";
import { cn, formatRelativeTime, getInitials } from "@/lib/utils";

const TILE_LAYERS = {
  osm: {
    label: "OSM",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  satellite: {
    label: "Satellite",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri World Imagery",
    maxZoom: 18,
  },
};

function createEmployeeMarkerIcon(emp, isSelected) {
  const isOnDuty = emp.status === "on_duty";
  const initials = getInitials(emp.name || "EM");
  const bg = isOnDuty
    ? "linear-gradient(135deg,#174731,#2E8B3D)"
    : "linear-gradient(135deg,#64748b,#475569)";
  const ring = isSelected
    ? "0 0 0 4px rgba(27,81,57,0.32), 0 8px 18px rgba(0,0,0,0.28)"
    : "0 4px 12px rgba(0,0,0,0.25)";
  const size = isSelected ? 40 : 34;

  return L.divIcon({
    className: "ft-div-icon",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 4],
    html: `
      <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
        ${isOnDuty ? '<span class="ft-pin-pulse"></span>' : ""}
        <div style="position:relative;z-index:2;width:${size}px;height:${size}px;border-radius:9999px;background:${bg};color:#fff;font-weight:700;font-size:${
      isSelected ? "13px" : "11px"
    };display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:${ring};">
          ${initials}
        </div>
      </div>
    `,
  });
}

function createRouteStopIcon(index, total, isActive, isStillOnDuty = false) {
  const isStart = index === 0;
  const isEnd = index === total - 1 && total > 1;

  // Keep intermediate stops sleek so the real road route stays crisp and uncluttered,
  // while START, END/LIVE, and the currently selected stop pop out clearly.
  if (!isStart && !isEnd && !isActive) {
    return L.divIcon({
      className: "ft-div-icon",
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      popupAnchor: [0, -10],
      html: `
        <div style="width:14px;height:14px;border-radius:9999px;background:#1B5139;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.32);"></div>
      `,
    });
  }

  const label = isStart ? "START" : isEnd ? (isStillOnDuty ? "LIVE" : "END") : `#${index + 1}`;
  const bg = isStart
    ? "linear-gradient(135deg,#1E7A38,#45B248)"
    : isEnd
    ? isStillOnDuty
      ? "linear-gradient(135deg,#174731,#2E8B3D)"
      : "linear-gradient(135deg,#B45309,#F59E0B)"
    : "linear-gradient(135deg,#1B5139,#2E8B3D)";

  const pillWidth = isStart || isEnd ? 54 : 32;
  const pillHeight = 28;

  return L.divIcon({
    className: "ft-div-icon",
    iconSize: [pillWidth, pillHeight],
    iconAnchor: [pillWidth / 2, pillHeight / 2],
    popupAnchor: [0, -16],
    html: `
      <div style="position:relative;width:${pillWidth}px;height:${pillHeight}px;display:flex;align-items:center;justify-content:center;">
        ${isEnd && isStillOnDuty ? '<span class="ft-pin-pulse"></span>' : ""}
        <div style="position:relative;z-index:2;width:${pillWidth}px;height:${pillHeight}px;border-radius:9999px;background:${bg};color:#fff;font-weight:800;font-size:10px;letter-spacing:0.04em;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff;box-shadow:${
      isActive
        ? "0 0 0 4px rgba(46,139,61,0.38), 0 6px 14px rgba(0,0,0,0.3)"
        : "0 4px 10px rgba(0,0,0,0.28)"
    };">
          ${label}
        </div>
      </div>
    `,
  });
}

function createRoadDirectionArrowIcon(bearing = 0) {
  const angle = Number.isFinite(bearing) ? Math.round(bearing) : 0;
  return L.divIcon({
    className: "ft-div-icon",
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    html: `
      <div style="width:20px;height:20px;display:flex;align-items:center;justify-content:center;transform:rotate(${angle}deg);pointer-events:none;">
        <div style="width:18px;height:18px;border-radius:9999px;background:#14532D;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
            <path d="M12 3L20 19L12 15L4 19L12 3Z" />
          </svg>
        </div>
      </div>
    `,
  });
}

function createVisitMarkerIcon(status) {
  const completed = status === "Completed";
  const bg = completed
    ? "linear-gradient(135deg,#1B5139,#2E8B3D)"
    : "linear-gradient(135deg,#D97706,#F59E0B)";
  return L.divIcon({
    className: "ft-div-icon",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
    html: `
      <div style="width:30px;height:30px;border-radius:8px;background:${bg};color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.26);">
        ${completed ? "✓" : "●"}
      </div>
    `,
  });
}

function createSelfMarkerIcon() {
  return L.divIcon({
    className: "ft-div-icon",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
    html: `
      <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
        <span class="ft-pin-pulse"></span>
        <div style="position:relative;z-index:2;width:16px;height:16px;border-radius:9999px;background:#1B5139;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);"></div>
      </div>
    `,
  });
}

function MapViewportController({
  employees,
  selectedId,
  routePoints,
  roadCoords,
  activeStopIndex,
  visitMarkers,
  userLocation,
  fitTrigger,
}) {
  const map = useMap();
  const hasFittedInitialRef = useRef(false);
  const lastRouteKeyRef = useRef("");
  const lastSelectedRef = useRef(null);
  const lastStopRef = useRef(null);

  const allCoords = useMemo(() => {
    const pts = [];
    if (roadCoords?.length) {
      roadCoords.forEach((pair) => {
        if (Array.isArray(pair) && typeof pair[0] === "number" && typeof pair[1] === "number") {
          pts.push(pair);
        }
      });
    } else if (routePoints?.length) {
      routePoints.forEach((p) => {
        if (typeof p.lat === "number" && typeof p.lng === "number") pts.push([p.lat, p.lng]);
      });
    } else if (visitMarkers?.length) {
      visitMarkers.forEach((v) => {
        if (typeof v.coords?.lat === "number" && typeof v.coords?.lng === "number") {
          pts.push([v.coords.lat, v.coords.lng]);
        }
      });
    } else if (userLocation && typeof userLocation.lat === "number") {
      pts.push([userLocation.lat, userLocation.lng]);
    } else if (employees?.length) {
      employees.forEach((e) => {
        if (typeof e.location?.lat === "number" && typeof e.location?.lng === "number") {
          pts.push([e.location.lat, e.location.lng]);
        }
      });
    }
    return pts;
  }, [employees, routePoints, roadCoords, visitMarkers, userLocation]);

  const routeSignature = useMemo(() => {
    if (!routePoints?.length) return "";
    const first = routePoints[0];
    const last = routePoints[routePoints.length - 1];
    return `${routePoints.length}:${first?.lat}:${first?.lng}:${last?.lat}:${last?.lng}`;
  }, [routePoints]);

  // Auto-fit bounds on initial render, new route date/employee load, or explicit fit click
  useEffect(() => {
    if (!allCoords.length) return;
    const routeChanged = routeSignature && routeSignature !== lastRouteKeyRef.current;
    if (!hasFittedInitialRef.current || routeChanged || fitTrigger > 0) {
      hasFittedInitialRef.current = true;
      if (routeSignature) lastRouteKeyRef.current = routeSignature;
      if (allCoords.length === 1) {
        map.setView(allCoords[0], 15, { animate: true });
      } else {
        const bounds = L.latLngBounds(allCoords);
        map.fitBounds(bounds, { padding: [46, 46], maxZoom: 16, animate: true });
      }
    }
  }, [allCoords, routeSignature, fitTrigger, map]);

  // Smooth flyTo when user clicks an employee in the sidebar
  useEffect(() => {
    if (!selectedId || selectedId === lastSelectedRef.current) return;
    lastSelectedRef.current = selectedId;
    const emp = employees.find((e) => e.id === selectedId);
    if (emp && typeof emp.location?.lat === "number" && typeof emp.location?.lng === "number") {
      map.flyTo([emp.location.lat, emp.location.lng], 15, { duration: 1.0 });
    }
  }, [selectedId, employees, map]);

  // Smooth flyTo when user clicks a route stop in the timeline
  useEffect(() => {
    if (
      activeStopIndex === null ||
      activeStopIndex === undefined ||
      activeStopIndex === lastStopRef.current
    ) {
      return;
    }
    lastStopRef.current = activeStopIndex;
    const pt = routePoints?.[activeStopIndex];
    if (pt && typeof pt.lat === "number" && typeof pt.lng === "number") {
      map.flyTo([pt.lat, pt.lng], 16, { duration: 0.85 });
    }
  }, [activeStopIndex, routePoints, map]);

  // Smooth pan when employee's own live GPS updates on mobile check-in map
  useEffect(() => {
    if (
      userLocation &&
      typeof userLocation.lat === "number" &&
      !employees?.length &&
      !routePoints?.length
    ) {
      map.flyTo([userLocation.lat, userLocation.lng], 16, { duration: 0.8 });
    }
  }, [userLocation, employees?.length, routePoints?.length, map]);

  return null;
}

export default function LeafletMapCore({
  employees = [],
  selectedId = null,
  onSelectEmployee,
  routePoints = [],
  activeStopIndex = null,
  isStillOnDuty = false,
  visitMarkers = [],
  userLocation = null,
  userTrail = [],
  heightClass = "h-[460px]",
  compact = false,
}) {
  const [tileMode, setTileMode] = useState("osm"); // osm | satellite
  const [fitTrigger, setFitTrigger] = useState(0);
  const [snappedResult, setSnappedResult] = useState({
    key: "",
    roadCoords: [],
    arrows: [],
    snapped: false,
  });

  const routeKey = useMemo(() => {
    if (!routePoints?.length) return "";
    return routePoints
      .map((p) => `${Number(p.lat).toFixed(5)},${Number(p.lng).toFixed(5)}`)
      .join("|");
  }, [routePoints]);

  // Snap Location History waypoints onto real OSM roads via free OSRM routing
  useEffect(() => {
    if (!routeKey || routePoints.length < 2) return;
    const controller = new AbortController();

    snapRouteToRoads(routePoints, controller.signal).then((res) => {
      if (res && !controller.signal.aborted) {
        setSnappedResult({ key: routeKey, ...res });
      }
    });

    return () => controller.abort();
  }, [routeKey, routePoints]);

  const initialCenter = useMemo(() => {
    if (userLocation && typeof userLocation.lat === "number") {
      return [userLocation.lat, userLocation.lng];
    }
    if (routePoints?.length) {
      return [routePoints[0].lat, routePoints[0].lng];
    }
    if (visitMarkers?.length && visitMarkers[0].coords) {
      return [visitMarkers[0].coords.lat, visitMarkers[0].coords.lng];
    }
    const sel = employees.find((e) => e.id === selectedId) || employees[0];
    if (sel?.location) return [sel.location.lat, sel.location.lng];
    return [23.7925, 90.4078];
  }, [employees, selectedId, routePoints, visitMarkers, userLocation]);

  const activeTile = TILE_LAYERS[tileMode] || TILE_LAYERS.osm;

  const hasSnappedForCurrent =
    Boolean(routeKey) &&
    snappedResult.key === routeKey &&
    snappedResult.roadCoords.length > 1;

  const isSnappingRoads =
    Boolean(routeKey) && routePoints.length > 1 && snappedResult.key !== routeKey;

  const polylinePositions = useMemo(() => {
    if (hasSnappedForCurrent) {
      return snappedResult.roadCoords;
    }
    if (routePoints?.length > 1) {
      return routePoints.map((p) => [p.lat, p.lng]);
    }
    if (userTrail?.length > 1) {
      return userTrail.map((p) => [p.lat, p.lng]);
    }
    return [];
  }, [hasSnappedForCurrent, snappedResult.roadCoords, routePoints, userTrail]);

  const roadArrows = hasSnappedForCurrent ? snappedResult.arrows : [];

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-md border border-[#1B5139]/18 bg-[#E9F1EA]",
        heightClass
      )}
    >
      <MapContainer
        center={initialCenter}
        zoom={13}
        scrollWheelZoom
        className="h-full w-full"
        zoomControl={!compact}
      >
        <TileLayer
          key={tileMode}
          url={activeTile.url}
          attribution={activeTile.attribution}
          maxZoom={activeTile.maxZoom}
        />

        <MapViewportController
          employees={employees}
          selectedId={selectedId}
          routePoints={routePoints}
          roadCoords={hasSnappedForCurrent ? snappedResult.roadCoords : null}
          activeStopIndex={activeStopIndex}
          visitMarkers={visitMarkers}
          userLocation={userLocation}
          fitTrigger={fitTrigger}
        />

        {/* Road-Snapped Navigation Route Polyline */}
        {polylinePositions.length > 1 && (
          <>
            <Polyline
              positions={polylinePositions}
              pathOptions={{
                color: tileMode === "satellite" ? "#FFFFFF" : "#123C28",
                weight: 9,
                opacity: tileMode === "satellite" ? 0.85 : 0.9,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
            <Polyline
              positions={polylinePositions}
              pathOptions={{
                color: tileMode === "satellite" ? "#22C55E" : "#34D399",
                weight: 4.5,
                opacity: 1,
                lineCap: "round",
                lineJoin: "round",
              }}
            />
          </>
        )}

        {/* Directional Road Flow Arrows along the snapped street route */}
        {roadArrows.map((arrow, idx) => (
          <Marker
            key={`arrow-${idx}-${arrow.lat.toFixed(5)}`}
            position={[arrow.lat, arrow.lng]}
            icon={createRoadDirectionArrowIcon(arrow.bearing)}
            interactive={false}
          />
        ))}

        {/* Daily Route History Markers (START / Stops / END or LIVE) */}
        {routePoints.map((pt, idx) => (
          <Marker
            key={`${pt.id || pt.time}-${idx}`}
            position={[pt.lat, pt.lng]}
            icon={createRouteStopIcon(idx, routePoints.length, activeStopIndex === idx, isStillOnDuty)}
            zIndexOffset={
              idx === 0 || idx === routePoints.length - 1 || activeStopIndex === idx ? 500 : 100
            }
          >
            <Popup>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-heading font-bold text-[#1B5139]">
                    {idx === 0
                      ? "Start (Check-In)"
                      : idx === routePoints.length - 1 && routePoints.length > 1
                      ? isStillOnDuty
                        ? "Current (Still On Duty)"
                        : "End (Check-Out)"
                      : `Stop #${idx + 1}`}
                  </p>
                  {pt.isBackground && (
                    <span className="rounded bg-[#E0F5E4] text-[#17592F] px-1.5 py-0.5 text-[10px] font-bold">
                      Background
                    </span>
                  )}
                </div>
                <p className="font-semibold text-[#14221A]">{pt.label || "GPS Waypoint"}</p>
                <p className="text-xs text-[#52675C]">Time: {pt.time || "—"}</p>
                <p className="text-[11px] text-[#6F8578]">
                  {Number(pt.lat).toFixed(5)}, {Number(pt.lng).toFixed(5)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Live Employee Markers with Rich Popups */}
        {employees.map((emp) => {
          if (typeof emp.location?.lat !== "number" || typeof emp.location?.lng !== "number") {
            return null;
          }
          const isSelected = selectedId === emp.id;
          const isOnDuty = emp.status === "on_duty";
          const battery = emp.location?.batteryLevel ?? emp.batteryLevel;
          const accuracy = emp.location?.accuracy;

          return (
            <React.Fragment key={emp.id}>
              <Marker
                position={[emp.location.lat, emp.location.lng]}
                icon={createEmployeeMarkerIcon(emp, isSelected)}
                eventHandlers={{
                  click: () => onSelectEmployee?.(emp.id),
                }}
              >
                <Popup>
                  <div className="space-y-2 text-xs text-[#14221A]">
                    <div className="flex items-start justify-between gap-2 pb-1.5 border-b border-[#1B5139]/12">
                      <div>
                        <p className="font-heading text-sm font-bold text-[#14221A]">{emp.name}</p>
                        <p className="text-[11px] text-[#52675C]">
                          {emp.code} · {emp.team}
                        </p>
                      </div>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          isOnDuty
                            ? "bg-[#E0F5E4] text-[#17592F]"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {isOnDuty ? "On Duty" : emp.attendanceStatus || "Offline"}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-[#2A4235] leading-snug">
                      {emp.location.address || "Address unavailable"}
                    </p>

                    <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-[#1B5139]/10 text-[11px] text-[#52675C]">
                      <div>
                        <span className="block text-[10px] text-[#7A8F83]">Accuracy</span>
                        <strong className="text-[#14221A]">
                          {accuracy ? `±${Math.round(accuracy)}m` : "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#7A8F83]">Battery</span>
                        <strong className="text-[#14221A]">
                          {battery !== null && battery !== undefined ? `${battery}%` : "—"}
                        </strong>
                      </div>
                      <div>
                        <span className="block text-[10px] text-[#7A8F83]">Updated</span>
                        <strong className="text-[#14221A]">
                          {formatRelativeTime(emp.location.updatedAt)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>

              {isSelected && isOnDuty && (
                <Circle
                  center={[emp.location.lat, emp.location.lng]}
                  radius={Math.max(35, (accuracy || 12) * 3)}
                  pathOptions={{
                    color: "#2E8B3D",
                    fillColor: "#45B248",
                    fillOpacity: 0.14,
                    weight: 1.5,
                  }}
                />
              )}
            </React.Fragment>
          );
        })}

        {/* Field Visits Markers */}
        {visitMarkers.map((visit) => {
          if (typeof visit.coords?.lat !== "number" || typeof visit.coords?.lng !== "number") {
            return null;
          }
          return (
            <Marker
              key={visit.id}
              position={[visit.coords.lat, visit.coords.lng]}
              icon={createVisitMarkerIcon(visit.status)}
            >
              <Popup>
                <div className="space-y-1.5 text-xs">
                  <p className="font-heading text-sm font-bold text-[#14221A]">
                    {visit.clientName}
                  </p>
                  <p className="font-semibold text-[#1B5139]">{visit.purpose}</p>
                  <p className="text-[#52675C]">
                    {visit.employeeName} · {visit.status}
                  </p>
                  <p className="text-[#2A4235]">{visit.address}</p>
                  <p className="text-[11px] text-[#6F8578]">
                    In: {visit.checkInTime} · Out: {visit.checkOutTime}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Employee Self Live GPS Marker + Accuracy Circle */}
        {userLocation && typeof userLocation.lat === "number" && (
          <>
            <Marker
              position={[userLocation.lat, userLocation.lng]}
              icon={createSelfMarkerIcon()}
            >
              <Popup>
                <div className="space-y-1 text-xs">
                  <p className="font-heading text-sm font-bold text-[#1B5139]">Your Live Position</p>
                  <p className="text-[#2A4235]">
                    {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                  </p>
                  <p className="text-[#52675C]">
                    Accuracy: ±{Math.round(userLocation.accuracy || 10)}m
                  </p>
                </div>
              </Popup>
            </Marker>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={Math.max(20, userLocation.accuracy || 15)}
              pathOptions={{
                color: "#1B5139",
                fillColor: "#45B248",
                fillOpacity: 0.16,
                weight: 1.5,
              }}
            />
          </>
        )}
      </MapContainer>

      {/* Top-Left Status Badge */}
      {!compact && (
        <div className="pointer-events-none absolute top-3 left-14 z-[400]">
          <div className="inline-flex items-center gap-1.5 rounded-md bg-white/95 backdrop-blur-xs border border-[#1B5139]/18 px-2.5 py-1.5 text-xs font-bold text-[#14221A] shadow-sm">
            <Radio className="h-3.5 w-3.5 text-[#2E8B3D] animate-pulse" />
            {isSnappingRoads
              ? "Mapping Road Route..."
              : routePoints.length > 1
              ? "Road Route"
              : "Live Map"}
          </div>
        </div>
      )}

      {/* Top-Right OSM / Satellite Toggle + Fit Bounds Button */}
      <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5">
        <div className="inline-flex items-center rounded-md bg-white/95 backdrop-blur-xs border border-[#1B5139]/18 p-0.5 shadow-sm">
          <Layers className="h-3.5 w-3.5 text-[#1B5139] mx-1.5 hidden sm:block" />
          {[
            { key: "osm", label: "OSM" },
            { key: "satellite", label: "Satellite" },
          ].map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setTileMode(opt.key)}
              className={cn(
                "px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer",
                tileMode === opt.key
                  ? "bg-[#1B5139] text-white"
                  : "text-[#3C5648] hover:bg-[#EAF5EC]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFitTrigger((n) => n + 1)}
          title="Fit map to markers"
          aria-label="Fit map bounds"
          className="h-8 w-8 rounded-md bg-white/95 hover:bg-[#EAF5EC] text-[#1B5139] border border-[#1B5139]/18 shadow-sm flex items-center justify-center cursor-pointer"
        >
          <LocateFixed className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
