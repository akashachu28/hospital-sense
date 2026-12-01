"use client";

import { useEffect, useState, type ReactNode } from "react";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { H2, FOCUS, CARD } from "@/components/CommandCenter";

type Tab = "crowd" | "equip" | "clean" | "ot" | "vis";

const TABS: [Tab, string][] = [
  ["crowd", "Crowd and wait times"],
  ["equip", "Equipment"],
  ["clean", "Cleaning"],
  ["ot", "OT turnover"],
  ["vis", "Visitors and parking"],
];

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */
function Tile({ label, value, sub, crit, accent = "bg-teal-500" }: { label: string; value: ReactNode; sub?: string; crit?: boolean; accent?: string }) {
  return (
    <div className={`${CARD} relative overflow-hidden px-4 py-3.5`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${crit ? "bg-red-500" : accent}`} />
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-[28px] font-semibold leading-none tabular-nums tracking-tight ${crit ? "text-red-600" : "text-slate-900"}`}>{value}</p>
      <p className="mt-1.5 min-h-[1rem] text-xs text-slate-500">{sub}</p>
    </div>
  );
}
const Kpis = ({ children }: { children: ReactNode }) => <div className="grid gap-3 sm:grid-cols-3">{children}</div>;
const Panel = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <div className={`${CARD} p-4 ${className}`}>{title && <div className="mb-3"><H2>{title}</H2></div>}{children}</div>
);
function Meter({ value, max, warn = 0.7, color }: { value: number; max: number; warn?: number; color?: string }) {
  const pct = Math.min(100, (value / max) * 100);
  const c = color ?? (value > max ? "bg-red-500" : value / max > warn ? "bg-amber-400" : "bg-teal-500");
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${value} of ${max}`}>
      <div className={`h-full rounded-full ${c}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
/** Label + meter + text rows, used for occupancy and parking. */
function MeterRows({ rows, warn }: { rows: [string, number, number][]; warn?: number }) {
  return (
    <ul className="space-y-3.5">
      {rows.map(([l, v, max]) => (
        <li key={l} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate text-slate-700">{l}</span>
          <Meter value={v} max={max} warn={warn} />
          <span className={`tabular-nums ${v > max ? "font-semibold text-red-600" : "text-slate-600"}`}>{v} / {max}</span>
        </li>
      ))}
    </ul>
  );
}
function Table({ heads, children }: { heads: string[]; children: ReactNode }) {
  return (
    <div className={`${CARD} overflow-auto`}>
      <table className="w-full min-w-[560px] border-collapse text-sm">
        <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
          <tr>{heads.map((h) => <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="[&>tr]:border-b [&>tr]:border-slate-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-slate-50">{children}</tbody>
      </table>
    </div>
  );
}
const TD = ({ children, cls = "" }: { children: ReactNode; cls?: string }) => <td className={`px-4 py-2.5 ${cls}`}>{children}</td>;
const tone = (good: boolean, bad: boolean) => (bad ? "font-medium text-red-600" : good ? "font-medium text-emerald-600" : "font-medium text-amber-600");

/* ------------------------------------------------------------------ */
/* Tab content                                                         */
/* ------------------------------------------------------------------ */
function Crowd() {
  const f = [3, 4, 5, 6, 8, 9, 7, 6, 4, 3];
  return (
    <div className="space-y-4">
      <Kpis>
        <Tile label="ER waiting now" value="24 / 30" sub="Estimated wait 47 min" />
        <Tile label="Over limit" value="1 zone" sub="Main Entrance 22 / 15" crit />
        <Tile label="Peak expected" value="18:00" sub="11 arrivals per hour" accent="bg-amber-400" />
      </Kpis>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Occupancy vs limit">
          <MeterRows rows={[["ER Waiting", 24, 30], ["Main Entrance", 22, 15], ["Registration", 9, 20], ["Radiology", 6, 12], ["Pharmacy queue", 7, 10]]} />
        </Panel>
        <Panel title="ER arrivals forecast, next 10 hours">
          <svg viewBox="0 0 400 170" className="block h-auto w-full" role="img" aria-label="Forecast ER arrivals per hour">
            <line x1={8} x2={392} y1={140} y2={140} stroke="#e2e8f0" />
            {f.map((v, k) => (
              <g key={k}>
                <rect x={14 + k * 38} y={140 - v * 13} width={28} height={v * 13} rx={3} fill={v >= 8 ? "#f97316" : "#14b8a6"} />
                <text x={28 + k * 38} y={134 - v * 13} textAnchor="middle" fontSize={11} fill="#334155" fontFamily="ui-monospace, Menlo, monospace">{v}</text>
                <text x={28 + k * 38} y={158} textAnchor="middle" fontSize={10} fill="#64748b">{String((15 + k) % 24).padStart(2, "0")}:00</text>
              </g>
            ))}
          </svg>
          <p className="mt-2 text-xs text-slate-500">Orange hours are expected to need an extra officer and open overflow seating.</p>
        </Panel>
      </div>
    </div>
  );
}

function Equipment() {
  const rows = [
    ["Wheelchair", "WC-014", "ER Waiting", "In use", "2 min ago"],
    ["Wheelchair", "WC-007", "Main Entrance", "Available", "Now"],
    ["Stretcher", "ST-021", "Ambulance Bay", "In use", "Now"],
    ["IV pump", "IP-118", "Ward B", "In use", "4 min ago"],
    ["IV pump", "IP-122", "Not seen", "Missing", "2 h 10 m ago"],
    ["Wheelchair", "WC-003", "Not seen", "Missing", "3 h 05 m ago"],
    ["Stretcher", "ST-009", "Radiology", "Available", "12 min ago"],
  ];
  return (
    <div className="space-y-4">
      <Kpis>
        <Tile label="Wheelchairs free in ER" value="2 / 10" sub="Restock needed" crit />
        <Tile label="Stretchers free" value="4 / 12" sub="Normal" />
        <Tile label="Not seen over 2 h" value="3" sub="Check last-seen zones" accent="bg-amber-400" />
      </Kpis>
      <Table heads={["Item", "ID", "Last location", "Status", "Last seen"]}>
        {rows.map((r) => (
          <tr key={r[1]}>
            <TD cls="text-slate-800">{r[0]}</TD>
            <TD cls="font-mono text-xs text-slate-600">{r[1]}</TD>
            <TD cls="text-slate-600">{r[2]}</TD>
            <TD cls={r[3] === "In use" ? "text-slate-700" : tone(r[3] === "Available", r[3] === "Missing")}>{r[3]}</TD>
            <TD cls="font-mono text-xs text-slate-600">{r[4]}</TD>
          </tr>
        ))}
      </Table>
    </div>
  );
}

function Cleaning() {
  const rows = [
    ["Ward A · Bed 3", "Discharged 13:05", "Verified", "12 min on site"],
    ["ICU · Bay 2", "Discharged 13:40", "Verified", "18 min on site"],
    ["ER · Room 5", "Discharged 14:10", "In progress", "Started 14:25"],
    ["Ward B · Bed 6", "Discharged 12:20", "Overdue", "No cleaner seen"],
    ["Recovery · Bay 1", "Discharged 13:55", "Overdue", "No cleaner seen"],
    ["OT-2", "Case ended 14:00", "In progress", "Started 14:18"],
  ];
  return (
    <div className="space-y-4">
      <Kpis>
        <Tile label="Average turnover" value="31 min" sub="Target 30" accent="bg-amber-400" />
        <Tile label="Overdue rooms" value="2" sub="Over 60 min since discharge" crit />
        <Tile label="Verified today" value="26" sub="By camera presence and wipe motion" accent="bg-emerald-500" />
      </Kpis>
      <Table heads={["Room", "Event", "Cleaning status", "Evidence"]}>
        {rows.map((r) => (
          <tr key={r[0]}>
            <TD cls="text-slate-800">{r[0]}</TD>
            <TD cls="text-slate-500">{r[1]}</TD>
            <TD cls={tone(r[2] === "Verified", r[2] === "Overdue")}>{r[2]}</TD>
            <TD cls="text-slate-500">{r[3]}</TD>
          </tr>
        ))}
      </Table>
      <p className="text-xs text-slate-500">Verification uses presence time and motion only. It does not identify the cleaner.</p>
    </div>
  );
}

function OT() {
  const rooms: [string, string, string, string, number, string][] = [
    ["OT-1", "In surgery", "—", "Case 2 starts 15:30", 0, "bg-teal-500"],
    ["OT-2", "Cleaning", "Turnover 18 of 30 min", "Next case 14:50", 60, "bg-teal-500"],
    ["OT-3", "Room ready", "Turnover 26 min", "Next case 14:45", 100, "bg-emerald-500"],
    ["OT-4", "Setup", "Turnover 34 of 30 min", "Next case 14:55", 100, "bg-amber-400"],
  ];
  return (
    <div className="space-y-4">
      <Kpis>
        <Tile label="Average turnover" value="29 min" sub="Target 30" />
        <Tile label="Rooms ready" value="1 / 4" />
        <Tile label="Over target today" value="2 cases" sub="Longest 41 min" accent="bg-amber-400" />
      </Kpis>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {rooms.map(([n, st, t, next, pct, c]) => (
          <div key={n} className={`${CARD} space-y-2 p-4`}>
            <p className="text-sm font-semibold text-slate-900">{n} <span className="font-normal text-slate-500">· {st}</span></p>
            <p className="text-xs text-slate-500">{t}</p>
            <Meter value={pct} max={100} color={c} />
            <p className="text-xs text-slate-500">{next}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Visitors() {
  return (
    <div className="space-y-4">
      <Kpis>
        <Tile label="Visitors in building" value="214" sub="Limit 400" />
        <Tile label="After-hours entries" value="0" sub="Visiting ends 20:00" accent="bg-emerald-500" />
        <Tile label="Vehicles idling at bay" value="1" sub="14 min, Ambulance Bay" crit />
      </Kpis>
      <Panel title="Parking occupancy">
        <MeterRows warn={0.85} rows={[["Visitor lot A", 182, 200], ["Staff lot B", 240, 260], ["ER short-stay", 9, 12], ["Ambulance Bay", 3, 4]]} />
      </Panel>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function OperationsPage() {
  const [tab, setTab] = useState<Tab>("crowd");
  const [clock, setClock] = useState("");

  useEffect(() => {
    const upd = () => setClock(new Date().toLocaleTimeString("en-GB"));
    upd();
    const t = setInterval(upd, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Operations</h1>
          <p className="mt-1 text-sm text-slate-500">Camera-based counts and tracking that keep the hospital running.</p>
        </div>
        
      </div>

      {/* Tabs — scroll sideways on small screens instead of wrapping or clipping */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="inline-flex min-w-max rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Operations area">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
              className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors ${FOCUS} ${tab === k ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
          ))}
        </div>
      </div>

      {tab === "crowd" && <Crowd />}
      {tab === "equip" && <Equipment />}
      {tab === "clean" && <Cleaning />}
      {tab === "ot" && <OT />}
      {tab === "vis" && <Visitors />}
    </div>
  );
}