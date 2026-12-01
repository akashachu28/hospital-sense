"use client";

import { useState, useEffect } from "react";
import { INCIDENTS } from "@/lib/data";

export default function Navbar() {
  const [time, setTime] = useState("");
  const criticalCount = INCIDENTS.filter(
    (i) => i.severity === "critical" && (i.status === "New" || i.status === "Dispatched")
  ).length;

  useEffect(() => {
    function tick() {
      setTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="h-14 border-b border-gray-200 bg-white flex items-center gap-4 px-4 shrink-0 col-span-2">
      {/* Brand */}
      <div className="flex items-baseline gap-2.5 shrink-0">
        <span className="font-semibold text-[17px] tracking-tight text-gray-900">
          Hospital<span className="text-blue-600">Sense</span>
        </span>
        <span className="text-xs text-gray-400 border-l border-gray-200 pl-2.5">
          AI Video Intelligence
        </span>
      </div>

      {/* Site selector */}
      <div className="hidden sm:flex items-center gap-1 ml-2">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-3.5 h-3.5 text-gray-400" aria-hidden>
          <path d="M8 2C5.8 2 4 3.8 4 6c0 3 4 8 4 8s4-5 4-8c0-2.2-1.8-4-4-4z" />
          <circle cx="8" cy="6" r="1.5" />
        </svg>
        <span className="text-xs text-gray-500">St. Mary's General Hospital</span>
      </div>

      <div className="flex-1" />

      {/* Critical alert banner */}
      {criticalCount > 0 && (
        <div className="hidden md:flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-md px-2.5 py-1">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
          </span>
          <span className="text-xs font-semibold text-red-700">
            {criticalCount} critical alert{criticalCount !== 1 ? "s" : ""}
          </span>
        </div>
      )}

      {/* Clock */}
      <span className="font-mono text-sm tabular-nums text-gray-700 hidden sm:block">
        {time}
      </span>

      {/* Role selector */}
      <select
        className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 hidden md:block"
        defaultValue="operator"
        aria-label="View as role"
      >
        <option value="operator">Security Operator</option>
        <option value="nurse">Charge Nurse</option>
        <option value="manager">Security Manager</option>
        <option value="admin">Risk & Compliance</option>
      </select>

      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-semibold text-blue-700 shrink-0">
        MR
      </div>
    </header>
  );
}
