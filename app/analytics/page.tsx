"use client";

import { useEffect, useState, type ReactNode } from "react";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { H2, CARD } from "@/components/CommandCenter";

/* ------------------------------------------------------------------ */
/* Demo data (same series as the HTML prototype, last 7 days)          */
/* Replace these constants with real aggregates when the API is ready. */
/* ------------------------------------------------------------------ */
const DAYS = ["Nov 24", "Nov 25", "Nov 26", "Nov 27", "Nov 28", "Nov 29", "Nov 30"];

const SERIES: [string, number[], string][] = [
  ["Falls", [5, 4, 6, 5, 4, 7, 4], "#3b82f6"],
  ["Violence", [4, 5, 3, 4, 6, 5, 4], "#ef4444"],
  ["Restricted", [2, 3, 1, 2, 2, 1, 1], "#eab308"],
  ["Infant", [0, 0, 1, 0, 0, 0, 1], "#a855f7"],
  ["Fire / smoke", [1, 0, 0, 2, 0, 1, 2], "#f97316"],
  ["Other", [3, 4, 2, 3, 4, 3, 2], "#94a3b8"],
];

const ACK_SECONDS = [74, 68, 71, 59, 55, 52, 48];

const HEAT_HOURS = ["00", "03", "06", "09", "12", "15", "18", "21"];
const HEAT_ZONES = ["ER Waiting", "Main Entrance", "Pharmacy", "ICU", "Ward B", "Behavioral Health", "Stairwell B Exit", "Staff Pantry"];
const HEAT_WEIGHTS = [
  [1, 0, 1, 2, 3, 3, 4, 3],
  [0, 0, 1, 3, 3, 2, 2, 1],
  [0, 0, 1, 2, 2, 3, 1, 1],
  [1, 1, 2, 2, 2, 2, 1, 1],
  [1, 1, 1, 2, 2, 2, 2, 1],
  [2, 3, 2, 1, 1, 1, 1, 2],
  [0, 1, 0, 0, 1, 1, 0, 0],
  [0, 0, 0, 1, 1, 0, 1, 0],
];

const TOP_ZONES: [string, number, string, "up" | "down" | "flat"][] = [
  ["ER Waiting", 14, "Violence", "up"],
  ["Pharmacy", 9, "Restricted", "flat"],
  ["Main Entrance", 9, "Crowding", "down"],
  ["ICU", 8, "Falls", "flat"],
  ["Ward B", 6, "Falls", "down"],
];
const TREND_LABEL = { up: "Rising", down: "Falling", flat: "Steady" } as const;
const TREND_CLASS = { up: "text-red-600", down: "text-emerald-600", flat: "text-slate-500" } as const;

/* Deterministic pseudo-random so server and client render the same heatmap. */
const rnd = (seed: number) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
const HEAT: number[][] = (() => {
  const r = rnd(31);
  return HEAT_WEIGHTS.map((row) => row.map((k) => Math.round(k * (1.5 + r() * 2.5))));
})();

/* ------------------------------------------------------------------ */
/* Small pieces (same look as the Operations page)                     */
/* ------------------------------------------------------------------ */
function Tile({ label, value, sub, accent = "bg-teal-500" }: { label: string; value: ReactNode; sub?: string; accent?: string }) {
  return (
    <div className={`${CARD} relative overflow-hidden px-4 py-3.5`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} />
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-[28px] font-semibold leading-none tabular-nums tracking-tight text-slate-900">{value}</p>
      <p className="mt-1.5 min-h-[1rem] text-xs text-slate-500">{sub}</p>
    </div>
  );
}
const Panel = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <div className={`${CARD} p-4 ${className}`}>{title && <div className="mb-3"><H2>{title}</H2></div>}{children}</div>
);

/* ------------------------------------------------------------------ */
/* Charts                                                              */
/* ------------------------------------------------------------------ */
function StackedChart() {
  const W = 640, H = 230, bw = 50, gap = 26, x0 = 44, y0 = 190, sc = 150 / 28;
  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Alerts per day by type">
        {[0, 10, 20, 28].map((v) => {
          const y = y0 - v * sc;
          return (
            <g key={v}>
              <line x1={x0 - 6} x2={W - 10} y1={y} y2={y} stroke="#e2e8f0" />
              <text x={x0 - 10} y={y + 4} textAnchor="end" fill="#64748b" fontSize={11} fontFamily="ui-monospace, Menlo, monospace">{v}</text>
            </g>
          );
        })}
        {DAYS.map((d, k) => {
          let y = y0, total = 0;
          const x = x0 + k * (bw + gap);
          const bars = SERIES.map(([name, vals, color]) => {
            const h = vals[k] * sc;
            y -= h;
            total += vals[k];
            return (
              <rect key={name} x={x} y={y} width={bw} height={h} fill={color}>
                <title>{`${d} ${name}: ${vals[k]}`}</title>
              </rect>
            );
          });
          return (
            <g key={d}>
              {bars}
              <text x={x + bw / 2} y={y - 5} textAnchor="middle" fill="#334155" fontSize={11} fontFamily="ui-monospace, Menlo, monospace">{total}</text>
              <text x={x + bw / 2} y={y0 + 18} textAnchor="middle" fill="#64748b" fontSize={11}>{d}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
        {SERIES.map(([name, , color]) => (
          <span key={name} className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: color }} />{name}</span>
        ))}
      </div>
    </>
  );
}

function TrendChart() {
  const W = 640, H = 190, x0 = 44, x1 = 620, y0 = 150, y1 = 20, lo = 40, hi = 80;
  const X = (i: number) => x0 + (i * (x1 - x0)) / 6;
  const Y = (a: number) => y0 - ((a - lo) * (y0 - y1)) / (hi - lo);
  const line = ACK_SECONDS.map((a, i) => `${i ? "L" : "M"}${X(i)} ${Y(a)}`).join(" ");
  const first = ACK_SECONDS[0], last = ACK_SECONDS[ACK_SECONDS.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Mean time to acknowledge fell from ${first} to ${last} seconds over 7 days`}>
      {[40, 60, 80].map((a) => (
        <g key={a}>
          <line x1={x0} x2={x1} y1={Y(a)} y2={Y(a)} stroke="#e2e8f0" />
          <text x={x0 - 8} y={Y(a) + 4} textAnchor="end" fill="#64748b" fontSize={11} fontFamily="ui-monospace, Menlo, monospace">{a}s</text>
        </g>
      ))}
      <path d={`${line} L${X(6)} ${y0} L${X(0)} ${y0}Z`} fill="#14b8a6" opacity={0.12} />
      <path d={line} stroke="#14b8a6" strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {ACK_SECONDS.map((a, i) => (
        <g key={i}>
          <circle cx={X(i)} cy={Y(a)} r={i === 6 ? 5 : 3} fill="#14b8a6" />
          <text x={X(i)} y={y0 + 20} textAnchor="middle" fill="#64748b" fontSize={11}>{DAYS[i].slice(4)}</text>
        </g>
      ))}
      <text x={X(6)} y={Y(last) - 10} textAnchor="end" fill="#0f172a" fontSize={12} fontFamily="ui-monospace, Menlo, monospace">{last} s</text>
    </svg>
  );
}

function Heatmap() {
  return (
    <div className="overflow-x-auto">
      <div
        className="grid min-w-[520px] gap-[3px] text-xs"
        style={{ gridTemplateColumns: "130px repeat(8, minmax(0, 1fr))" }}
        role="img"
        aria-label="Alert counts by zone and time of day"
      >
        <div />
        {HEAT_HOURS.map((h) => (
          <div key={h} className="py-1.5 text-center font-mono text-[11px] text-slate-500">{h}:00</div>
        ))}
        {HEAT_ZONES.map((z, i) => (
          <HeatRow key={z} zone={z} values={HEAT[i]} />
        ))}
      </div>
    </div>
  );
}
function HeatRow({ zone, values }: { zone: string; values: number[] }) {
  return (
    <>
      <div className="truncate py-1.5 pl-0.5 text-left text-slate-700">{zone}</div>
      {values.map((v, k) => (
        <div
          key={k}
          className={`rounded-[3px] py-1.5 text-center font-mono tabular-nums ${v > 7 ? "text-white" : "text-slate-700"}`}
          style={{ background: `rgba(13,148,136,${Math.max(0.04, v / 14).toFixed(2)})` }}
        >
          {v}
        </div>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function AnalyticsPage() {
  const [clock, setClock] = useState("");
  useEffect(() => {
    const upd = () => setClock(new Date().toLocaleTimeString("en-GB"));
    upd();
    const t = setInterval(upd, 1000);
    return () => clearInterval(t);
  }, []);

  const total = SERIES.reduce((a, [, v]) => a + v.reduce((x, y) => x + y, 0), 0);
  const fallsAndViolence = SERIES.filter(([n]) => n === "Falls" || n === "Violence").reduce((a, [, v]) => a + v.reduce((x, y) => x + y, 0), 0);
  const share = Math.round((fallsAndViolence / total) * 100);

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Analytics</h1>
          <p className="mt-1 text-sm text-slate-500">Last 7 days, St. Meridian Medical Center.</p>
        </div>
        
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Alerts, 7 days" value={total} sub={`Avg ${(total / 7).toFixed(1)} per day`} accent="bg-teal-500" />
        <Tile label="Mean time to acknowledge" value="48 s" sub="Down from 74 s on Nov 24" accent="bg-emerald-500" />
        <Tile label="Mean time to resolve" value="9m 20s" sub="Critical: 6m 05s" accent="bg-sky-500" />
        <Tile label="False alarm rate" value="11.4%" sub="Target under 15%" accent="bg-amber-400" />
        <Tile label="Falls and violence share" value={`${share}%`} sub="Of all alerts this week" accent="bg-violet-500" />
      </div>

      {/* Trend charts */}
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Alerts per day by type"><StackedChart /></Panel>
        <Panel title="Mean time to acknowledge"><TrendChart /></Panel>
      </div>

      {/* Where and when + top zones */}
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Where and when · alerts by zone and time of day, last 30 days">
          <Heatmap />
          <p className="mt-3 text-xs text-slate-500">
            ER Waiting peaks from 12:00 to 21:00. Behavioral Health peaks overnight. Use this to place staff.
          </p>
        </Panel>

        <Panel title="Top zones">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] border-collapse text-sm">
              <thead className="text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  {["Zone", "Alerts, 7 days", "Main type", "Trend"].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="[&>tr]:border-b [&>tr]:border-slate-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-slate-50">
                {TOP_ZONES.map(([zone, count, type, trend]) => (
                  <tr key={zone}>
                    <td className="px-2 py-2.5 text-slate-800">{zone}</td>
                    <td className="px-2 py-2.5 font-mono tabular-nums text-slate-700">{count}</td>
                    <td className="px-2 py-2.5 text-slate-600">{type}</td>
                    <td className={`px-2 py-2.5 font-medium ${TREND_CLASS[trend]}`}>{TREND_LABEL[trend]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </div>
  );
}