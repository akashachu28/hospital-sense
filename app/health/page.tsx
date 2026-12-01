"use client";

import { useEffect, useState, type ReactNode } from "react";
import { CAMERAS } from "@/lib/data";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { H2, FOCUS, CARD } from "@/components/CommandCenter";

type CamStatus = "online" | "degraded" | "offline";
type Filter = "all" | CamStatus;

const NODES = [
  { id: "EDGE-01", floor: "Ground", gpu: 38, mem: 52, uptime: "14 d 7 h" },
  { id: "EDGE-02", floor: "Level 1", gpu: 44, mem: 61, uptime: "14 d 7 h" },
  { id: "EDGE-03", floor: "Level 2", gpu: 41, mem: 57, uptime: "9 d 2 h" },
  { id: "EDGE-04", floor: "Level 3", gpu: 47, mem: 66, uptime: "14 d 7 h" },
];
const ENGINES = "Fall, aggression, fire and smoke, zone access, infant guard";

const STATUS_TEXT: Record<CamStatus, string> = { online: "text-emerald-600", degraded: "text-amber-600", offline: "text-red-600" };
const STATUS_DOT: Record<CamStatus, string> = { online: "bg-emerald-500", degraded: "bg-amber-400", offline: "bg-red-500" };

function Tile({ label, value, sub, tone = "text-slate-900", accent }: { label: string; value: ReactNode; sub?: string; tone?: string; accent: string }) {
  return (
    <div className={`${CARD} relative overflow-hidden px-4 py-3.5`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} />
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-[28px] font-semibold leading-none tabular-nums tracking-tight ${tone}`}>{value}</p>
      <p className="mt-1.5 min-h-[1rem] text-xs text-slate-500">{sub}</p>
    </div>
  );
}

function Meter({ label, pct, warn = 70, crit = 85 }: { label: string; pct: number; warn?: number; crit?: number }) {
  const color = pct >= crit ? "bg-red-500" : pct >= warn ? "bg-amber-400" : "bg-teal-500";
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-slate-500">{label}</span>
        <span className="font-medium tabular-nums text-slate-700">{pct}%</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${label} ${pct} percent`}>
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function HealthPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [clock, setClock] = useState("");

  useEffect(() => {
    const upd = () => setClock(new Date().toLocaleTimeString("en-GB"));
    upd();
    const t = setInterval(upd, 1000);
    return () => clearInterval(t);
  }, []);

  const count = (s: CamStatus) => CAMERAS.filter((c) => c.status === s).length;
  const online = count("online"), degraded = count("degraded"), offline = count("offline");
  const rows = CAMERAS.filter((c) => filter === "all" || c.status === filter);
  const camsOn = (node: string) => CAMERAS.filter((c) => c.node === node).length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">System Health</h1>
          <p className="mt-1 text-sm text-slate-500">Cameras, edge AI nodes and detection engines.</p>
        </div>
        
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Cameras online" value={<>{online} <span className="text-base font-normal text-slate-400">/ {CAMERAS.length}</span></>} sub={`${Math.round((online / CAMERAS.length) * 100)}% of fleet`} accent="bg-emerald-500" />
        <Tile label="Degraded" value={degraded} sub="Low frame rate" tone={degraded ? "text-amber-600" : undefined} accent="bg-amber-400" />
        <Tile label="Offline" value={offline} sub="Needs a technician" tone={offline ? "text-red-600" : undefined} accent="bg-red-500" />
        <Tile label="Edge nodes" value={<>{NODES.length} <span className="text-base font-normal text-slate-400">/ {NODES.length}</span></>} sub="Healthy" accent="bg-teal-500" />
        <Tile label="Avg alert latency" value="1.4 s" sub="Camera to console" accent="bg-sky-500" />
      </div>

      {/* Edge nodes */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {NODES.map((n) => (
          <div key={n.id} className={`${CARD} space-y-3 p-4`}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900"><span className="font-mono">{n.id}</span> <span className="font-normal text-slate-500">· {n.floor}</span></p>
                <p className="mt-0.5 text-xs text-slate-500">{camsOn(n.id)} cameras · up {n.uptime}</p>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />Running
              </span>
            </div>
            <Meter label="GPU" pct={n.gpu} />
            <Meter label="Memory" pct={n.mem} />
            <p className="border-t border-slate-100 pt-2.5 text-xs leading-snug text-slate-500"><span className="font-medium text-slate-600">Engines:</span> {ENGINES}</p>
          </div>
        ))}
      </div>

      {/* Camera table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <H2>All cameras</H2>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Camera status">
            {(["all", "online", "degraded", "offline"] as Filter[]).map((s) => (
              <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s}
                className={`rounded-md px-3 py-1 text-[13px] font-medium capitalize transition-colors ${FOCUS} ${filter === s ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>
                {s}
                <span className={`ml-1.5 text-xs tabular-nums ${filter === s ? "text-slate-300" : "text-slate-400"}`}>{s === "all" ? CAMERAS.length : count(s)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={`${CARD} max-h-[560px] overflow-auto`}>
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50 text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
              <tr>
                {["Camera", "Location", "Floor", "Status", "FPS", "Latency", "Edge node"].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-medium text-slate-800">{c.id}</td>
                  <td className="px-4 py-2.5 text-slate-700">{c.zone}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">{c.floorName}</td>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-medium capitalize ${STATUS_TEXT[c.status]}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[c.status]}`} />{c.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-slate-700">{c.fps > 0 ? c.fps : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs tabular-nums text-slate-700">{c.status === "offline" ? "—" : `${c.latencyMs} ms`}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{c.node}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="p-10 text-center text-sm text-slate-500">No cameras match this filter.</div>}
        </div>
      </div>
    </div>
  );
}