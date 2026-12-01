"use client";

import { useState } from "react";
import { INCIDENTS, CAMERAS, type Incident } from "@/lib/data";

const FLOORS = [
  {
    n: 0,
    name: "Ground",
    rooms: [
      { name: "ER Waiting",    x: 20,  y: 20,  w: 170, h: 110 },
      { name: "Main Entrance", x: 200, y: 20,  w: 170, h: 110 },
      { name: "Pharmacy",      x: 380, y: 20,  w: 150, h: 110 },
      { name: "Ambulance Bay", x: 540, y: 20,  w: 170, h: 110 },
      { name: "Radiology",     x: 20,  y: 150, w: 230, h: 110 },
      { name: "Registration",  x: 260, y: 150, w: 230, h: 110 },
    ],
  },
  {
    n: 1,
    name: "Level 1",
    rooms: [
      { name: "Maternity Ward",      x: 20,  y: 20,  w: 170, h: 110 },
      { name: "NICU",                x: 200, y: 20,  w: 170, h: 110 },
      { name: "Operating Theatres",  x: 380, y: 20,  w: 150, h: 110 },
      { name: "Recovery",            x: 540, y: 20,  w: 170, h: 110 },
      { name: "Stairwell B Exit",    x: 20,  y: 150, w: 230, h: 110 },
      { name: "Cafeteria",           x: 260, y: 150, w: 230, h: 110 },
    ],
  },
  {
    n: 2,
    name: "Level 2",
    rooms: [
      { name: "ICU",              x: 20,  y: 20,  w: 170, h: 110 },
      { name: "Ward A",           x: 200, y: 20,  w: 170, h: 110 },
      { name: "Ward B",           x: 380, y: 20,  w: 150, h: 110 },
      { name: "Cardiac Step-down",x: 540, y: 20,  w: 170, h: 110 },
      { name: "Family Lounge",    x: 20,  y: 150, w: 230, h: 110 },
      { name: "Nurse Station",    x: 260, y: 150, w: 230, h: 110 },
    ],
  },
  {
    n: 3,
    name: "Level 3",
    rooms: [
      { name: "Pediatrics",        x: 20,  y: 20,  w: 170, h: 110 },
      { name: "Behavioral Health", x: 200, y: 20,  w: 170, h: 110 },
      { name: "Server Room",       x: 380, y: 20,  w: 150, h: 110 },
      { name: "Admin Offices",     x: 540, y: 20,  w: 170, h: 110 },
      { name: "Staff Pantry",      x: 20,  y: 150, w: 230, h: 110 },
      { name: "Rooftop Access",    x: 260, y: 150, w: 230, h: 110 },
    ],
  },
];

const SEV_STROKE: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
};

const SEV_FILL: Record<string, string> = {
  critical: "#fef2f2",
  high: "#fff7ed",
  medium: "#fefce8",
  low: "#eff6ff",
};

function isActive(i: Incident) {
  return i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";
}

export default function MapPage() {
  const [floor, setFloor] = useState(0);
  const floorDef = FLOORS[floor];
  const activeOnFloor = INCIDENTS.filter((i) => isActive(i) && i.floor === floor);
  const camsOnFloor = CAMERAS.filter((c) => c.floor === floor);

  const hotRooms = new Map<string, Incident>();
  activeOnFloor.forEach((inc) => {
    const existing = hotRooms.get(inc.zone);
    if (!existing || inc.severity < existing.severity) hotRooms.set(inc.zone, inc);
  });

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Floor Map</h1>
        <p className="text-sm text-gray-500 mt-0.5">Live camera and incident overlay</p>
      </div>

      {/* Floor selector */}
      <div className="flex gap-2 flex-wrap">
        {FLOORS.map((f) => {
          const alertCount = INCIDENTS.filter((i) => isActive(i) && i.floor === f.n).length;
          return (
            <button
              key={f.n}
              onClick={() => setFloor(f.n)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                floor === f.n
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {f.name}
              {alertCount > 0 && (
                <span className={`text-[11px] font-semibold rounded-full px-1.5 py-0.5 leading-none ${floor === f.n ? "bg-white/20 text-white" : "bg-red-100 text-red-600"}`}>
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SVG floor plan */}
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-4">
          <svg viewBox="0 0 730 285" className="w-full h-auto" role="img" aria-label={`Floor plan for ${floorDef.name}`}>
            {/* Background */}
            <rect width="730" height="285" fill="#f8fafc" rx="8" />
            {/* Corridor strip */}
            <rect x="10" y="140" width="710" height="20" fill="#e2e8f0" rx="2" />
            <text x="365" y="153" textAnchor="middle" fontSize="9" fill="#94a3b8" fontFamily="monospace">CORRIDOR</text>

            {floorDef.rooms.map((room) => {
              const inc = hotRooms.get(room.name);
              const stroke = inc ? SEV_STROKE[inc.severity] : "#cbd5e1";
              const fill = inc ? SEV_FILL[inc.severity] : "#f1f5f9";
              const strokeWidth = inc ? 2 : 1;
              const cam = camsOnFloor.find((c) => c.zone === room.name);
              const camColor = cam?.status === "online" ? "#22c55e" : cam?.status === "degraded" ? "#f59e0b" : "#ef4444";

              return (
                <g key={room.name}>
                  <rect
                    x={room.x} y={room.y} width={room.w} height={room.h}
                    fill={fill} stroke={stroke} strokeWidth={strokeWidth} rx="4"
                  />
                  {/* Room label */}
                  <text
                    x={room.x + room.w / 2} y={room.y + room.h / 2 - (inc ? 8 : 0)}
                    textAnchor="middle" fontSize="10" fill={inc ? "#374151" : "#64748b"}
                    fontFamily="system-ui, sans-serif" fontWeight={inc ? "600" : "400"}
                  >
                    {room.name.length > 16 ? room.name.slice(0, 15) + "…" : room.name}
                  </text>
                  {/* Incident label */}
                  {inc && (
                    <text
                      x={room.x + room.w / 2} y={room.y + room.h / 2 + 10}
                      textAnchor="middle" fontSize="9" fill={SEV_STROKE[inc.severity]}
                      fontFamily="monospace" fontWeight="600"
                    >
                      ▲ {inc.severity.toUpperCase()}
                    </text>
                  )}
                  {/* Camera dot */}
                  {cam && (
                    <circle cx={room.x + room.w - 10} cy={room.y + 10} r="4" fill={camColor} opacity="0.85" />
                  )}
                </g>
              );
            })}

            {/* Corridor cameras */}
            {camsOnFloor.filter((c) => c.zone.startsWith("Corridor")).map((cam, i) => {
              const camColor = cam.status === "online" ? "#22c55e" : cam.status === "degraded" ? "#f59e0b" : "#ef4444";
              const cx = i === 0 ? 220 : 490;
              return (
                <g key={cam.id}>
                  <circle cx={cx} cy={150} r="5" fill={camColor} opacity="0.85" />
                  <text x={cx} y={170} textAnchor="middle" fontSize="8" fill="#94a3b8" fontFamily="monospace">{cam.id}</text>
                </g>
              );
            })}
          </svg>

          {/* Legend */}
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
            {[
              { color: "#ef4444", label: "Critical" },
              { color: "#f97316", label: "High" },
              { color: "#eab308", label: "Medium" },
              { color: "#3b82f6", label: "Low" },
            ].map((l) => (
              <span key={l.label} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm border-2" style={{ borderColor: l.color, backgroundColor: l.color + "22" }} />
                {l.label} alert
              </span>
            ))}
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500" /> Camera online</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-yellow-400" /> Degraded</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500" /> Offline</span>
          </div>
        </div>

        {/* Side panel: active incidents + cameras on this floor */}
        <div className="space-y-4">
          {/* Active incidents on floor */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">
              Active on {floorDef.name}
              {activeOnFloor.length > 0 && (
                <span className="ml-2 text-xs font-semibold bg-red-100 text-red-600 rounded-full px-1.5 py-0.5">{activeOnFloor.length}</span>
              )}
            </h3>
            {activeOnFloor.length === 0 ? (
              <p className="text-xs text-gray-400">No active alerts on this floor.</p>
            ) : (
              <div className="space-y-2">
                {activeOnFloor.map((inc) => (
                  <div key={inc.id} className="flex items-start gap-2 text-xs">
                    <span className="mt-0.5 w-2 h-2 rounded-full shrink-0" style={{ background: SEV_STROKE[inc.severity] }} />
                    <div className="min-w-0">
                      <p className="font-medium text-gray-800 truncate">{inc.id}</p>
                      <p className="text-gray-500 truncate">{inc.zone} · {inc.minsAgo}m ago</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Camera status on floor */}
          <div className="bg-white border border-gray-200 rounded-xl p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-3">Cameras — {floorDef.name}</h3>
            <div className="space-y-1.5">
              {camsOnFloor.map((cam) => (
                <div key={cam.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      cam.status === "online" ? "bg-green-500" : cam.status === "degraded" ? "bg-yellow-400" : "bg-red-500"
                    }`} />
                    <span className="font-mono text-gray-700">{cam.id}</span>
                  </span>
                  <span className="text-gray-400 truncate ml-2">{cam.zone}</span>
                  <span className={`font-medium shrink-0 ml-2 ${
                    cam.status === "online" ? "text-green-600" : cam.status === "degraded" ? "text-yellow-600" : "text-red-500"
                  }`}>
                    {cam.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
