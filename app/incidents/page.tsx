"use client";

import { useState } from "react";
import { INCIDENTS, SEVERITY_ORDER, TYPE_LABEL, type Incident, type Severity, type IncidentStatus } from "@/lib/data";

const SEV_PILL: Record<string, string> = {
  critical: "bg-red-100 text-red-700 border border-red-200",
  high: "bg-orange-100 text-orange-700 border border-orange-200",
  medium: "bg-yellow-100 text-yellow-700 border border-yellow-200",
  low: "bg-blue-100 text-blue-700 border border-blue-200",
};

const STATUS_PILL: Record<string, string> = {
  New: "bg-red-500 text-white",
  Acknowledged: "bg-yellow-100 text-yellow-800 border border-yellow-200",
  Dispatched: "bg-blue-100 text-blue-800 border border-blue-200",
  Resolved: "bg-green-100 text-green-700 border border-green-200",
  "False alarm": "bg-gray-100 text-gray-500 border border-gray-200",
};

const SEV_BAR: Record<string, string> = {
  critical: "bg-red-500",
  high: "bg-orange-400",
  medium: "bg-yellow-400",
  low: "bg-blue-400",
};

type Filter = "all" | "active" | "resolved";

function isActive(i: Incident) {
  return i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";
}

export default function IncidentsPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [sevFilter, setSevFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selected, setSelected] = useState<string | null>(INCIDENTS[3].id);

  const filtered = INCIDENTS.filter((i) => {
    if (filter === "active" && !isActive(i)) return false;
    if (filter === "resolved" && (isActive(i))) return false;
    if (sevFilter !== "all" && i.severity !== sevFilter) return false;
    if (typeFilter !== "all" && i.type !== typeFilter) return false;
    return true;
  }).sort((a, b) => (isActive(b) ? 1 : 0) - (isActive(a) ? 1 : 0) || SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const detail = INCIDENTS.find((i) => i.id === selected) ?? null;
  const uniqueTypes = [...new Set(INCIDENTS.map((i) => i.type))];

  return (
    <div className="max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Incidents</h1>
          <p className="text-sm text-gray-500 mt-0.5">{INCIDENTS.length} total · {INCIDENTS.filter(isActive).length} active</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        {/* Feed toggle */}
        <div className="inline-flex border border-gray-200 rounded-lg overflow-hidden bg-white text-sm">
          {(["all", "active", "resolved"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 capitalize font-medium transition-colors ${filter === f ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700"}`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Severity */}
        <select
          value={sevFilter}
          onChange={(e) => setSevFilter(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All severities</option>
          {(["critical", "high", "medium", "low"] as Severity[]).map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>

        {/* Type */}
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All types</option>
          {uniqueTypes.map((t) => (
            <option key={t} value={t}>{TYPE_LABEL[t]}</option>
          ))}
        </select>

        <span className="text-xs text-gray-400 ml-1">{filtered.length} shown</span>
      </div>

      {/* Master-detail */}
      <div className="flex gap-4 items-start">
        {/* List */}
        <div className="flex-1 min-w-0 space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1">
          {filtered.map((inc) => (
            <button
              key={inc.id}
              onClick={() => setSelected(inc.id)}
              className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-all ${
                selected === inc.id
                  ? "border-blue-400 bg-blue-50"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              <div className={`w-1 self-stretch rounded-full mt-0.5 shrink-0 ${SEV_BAR[inc.severity]}`} />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-sm font-medium text-gray-900 truncate">{inc.title}</span>
                  <span className={`shrink-0 text-[11px] font-semibold uppercase tracking-wide rounded px-1.5 py-0.5 ${SEV_PILL[inc.severity]}`}>
                    {inc.severity}
                  </span>
                  <span className={`shrink-0 text-[11px] font-medium rounded px-1.5 py-0.5 ${STATUS_PILL[inc.status]}`}>
                    {inc.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  {inc.zone} · {inc.floorName} · {inc.minsAgo}m ago
                </p>
              </div>
              <div className="shrink-0 text-right text-xs">
                <p className="font-mono text-gray-700">{inc.time}</p>
                <p className="text-gray-400 mt-0.5">{inc.confidence}%</p>
              </div>
            </button>
          ))}
          {filtered.length === 0 && (
            <div className="text-center py-16 text-gray-400 text-sm bg-white rounded-xl border border-gray-200">
              No incidents match the current filters.
            </div>
          )}
        </div>

        {/* Detail pane */}
        {detail && (
          <div className="w-80 shrink-0 bg-white border border-gray-200 rounded-xl sticky top-0 max-h-[calc(100vh-220px)] overflow-y-auto">
            {/* Severity banner */}
            <div className={`h-1.5 rounded-t-xl ${SEV_BAR[detail.severity]}`} />
            <div className="p-4 space-y-4">
              {/* Title row */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-mono text-gray-400">{detail.id}</p>
                  <h2 className="text-sm font-semibold text-gray-900 mt-0.5 leading-snug">{detail.title}</h2>
                </div>
                <span className={`shrink-0 text-[11px] font-semibold uppercase tracking-wide border rounded px-1.5 py-0.5 ${SEV_PILL[detail.severity]}`}>
                  {detail.severity}
                </span>
              </div>

              {/* Meta grid */}
              <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                <div><span className="text-gray-400">Status</span>
                  <p><span className={`inline-block font-medium rounded px-1.5 py-0.5 mt-0.5 ${STATUS_PILL[detail.status]}`}>{detail.status}</span></p>
                </div>
                <div><span className="text-gray-400">Type</span><p className="font-medium text-gray-700 mt-0.5">{TYPE_LABEL[detail.type]}</p></div>
                <div><span className="text-gray-400">Zone</span><p className="font-medium text-gray-700 mt-0.5">{detail.zone}</p></div>
                <div><span className="text-gray-400">Floor</span><p className="font-medium text-gray-700 mt-0.5">{detail.floorName}</p></div>
                <div><span className="text-gray-400">Camera</span><p className="font-mono font-medium text-gray-700 mt-0.5">{detail.camera}</p></div>
                <div><span className="text-gray-400">Time</span><p className="font-mono font-medium text-gray-700 mt-0.5">{detail.time}</p></div>
                {detail.responder && (
                  <div className="col-span-2"><span className="text-gray-400">Responder</span><p className="font-medium text-gray-700 mt-0.5">{detail.responder}</p></div>
                )}
              </div>

              {/* Confidence bar */}
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">AI Confidence</span>
                  <span className="font-mono font-medium text-gray-700">{detail.confidence}%</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${detail.confidence}%` }} />
                </div>
              </div>

              {/* Reason */}
              <div>
                <p className="text-xs text-gray-400 mb-1">AI Reasoning</p>
                <p className="text-xs text-gray-700 leading-relaxed">{detail.reason}</p>
              </div>

              {/* Signal tags */}
              <div>
                <p className="text-xs text-gray-400 mb-2">Signals</p>
                <div className="flex flex-wrap gap-1.5">
                  {detail.signals.map((sig) => (
                    <span key={sig} className="text-xs border border-gray-200 rounded-full px-2.5 py-0.5 text-gray-600 bg-gray-50">
                      {sig}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-1 border-t border-gray-100">
                <button className="text-xs font-medium bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
                  Acknowledge
                </button>
                <button className="text-xs font-medium border border-gray-200 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                  Dispatch
                </button>
                <button className="text-xs font-medium border border-gray-200 text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                  False alarm
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
