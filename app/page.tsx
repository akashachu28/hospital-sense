"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { INCIDENTS, CAMERAS, SEVERITY_ORDER, type Incident, type Camera } from "@/lib/data";
import { useRole } from "@/lib/roles";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
type Sev = "critical" | "high" | "medium" | "low";
type Status = "New" | "Acknowledged" | "Dispatched" | "Resolved" | "False alarm";
type IncType =
  | "fall" | "violence" | "restricted" | "infant" | "fire" | "wandering"
  | "bedexit" | "crowd" | "duress" | "tamper" | "object";
type Role = "operator" | "nurse" | "manager" | "admin";

/** Your Incident plus the optional fields the HTML page used. All extras are optional. */
export type Inc = Omit<Incident, "status" | "severity"> & {
  status: Status;
  severity: Sev;
  type?: IncType;
  reason?: string;
  signals?: string[];
  notified?: string[];
  responder?: string;
  level?: number; // violence escalation stage 0-3
  timeline?: { time: string; who: string; text: string }[];
};
export type Entry = { time: string; who: string; text: string };

/* ------------------------------------------------------------------ */
/* Static config                                                       */
/* ------------------------------------------------------------------ */
export const TYPES: Record<IncType, { label: string; icon: string }> = {
  fall: { label: "Patient fall", icon: '<circle cx="15" cy="6" r="2"/><path d="M2 16h16M4 12l8-1 4 5"/>' },
  violence: { label: "Violence / aggression", icon: '<path d="M11 2L4 11h5l-1 7 7-9h-5z"/>' },
  restricted: { label: "Restricted-area access", icon: '<rect x="4" y="9" width="12" height="8" rx="1"/><path d="M7 9V6a3 3 0 016 0v3"/>' },
  infant: { label: "Infant security", icon: '<circle cx="10" cy="6" r="3"/><path d="M4 17c0-4 3-6 6-6s6 2 6 6z"/>' },
  fire: { label: "Fire / smoke", icon: '<path d="M10 2c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>' },
  wandering: { label: "Wandering", icon: '<path d="M3 10h12M11 5l5 5-5 5"/>' },
  bedexit: { label: "Bed exit", icon: '<path d="M2 15V5M2 11h16v4M2 15h16"/>' },
  crowd: { label: "Crowding", icon: '<circle cx="6" cy="7" r="2"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="12" r="2"/>' },
  duress: { label: "Staff duress", icon: '<path d="M10 3l7 13H3z"/><path d="M10 8v4M10 14.5v.5"/>' },
  tamper: { label: "Camera tampering", icon: '<rect x="3" y="6" width="14" height="9" rx="2"/><path d="M3 3l14 14"/>' },
  object: { label: "Unattended object", icon: '<rect x="3" y="7" width="14" height="9" rx="1"/><path d="M7 7V4h6v3"/>' },
};

export const RESPONDERS = [
  "Security Team A", "Security Team B", "Rapid Response Team", "ICU Charge Nurse",
  "Maternity Charge Nurse (Code Pink)", "Fire Marshal + Facilities (Code Red)", "Behavioral Health Team",
];
export const DEFAULT_RESPONDER: Record<IncType, string> = {
  fall: "Rapid Response Team", violence: "Security Team A", restricted: "Security Team B",
  infant: "Maternity Charge Nurse (Code Pink)", fire: "Fire Marshal + Facilities (Code Red)",
  wandering: "Behavioral Health Team", bedexit: "ICU Charge Nurse", crowd: "Security Team B",
  object: "Security Team B", duress: "Security Team A", tamper: "Security Team B",
};

export const STAGES = ["Verbal agitation", "Threatening posture", "Physical contact", "Weapon suspected"];
export const STAGE_ON = [
  "bg-sky-500 text-white",
  "bg-amber-400 text-slate-900",
  "bg-orange-500 text-white",
  "bg-red-600 text-white",
];
export const CHECKLIST = ["Patient assessed at bedside", "Vitals recorded", "Physician notified", "Incident report filed"];

const CODES = [
  { name: "Code Pink", desc: "Infant abduction", dot: "bg-pink-500" },
  { name: "Code Red", desc: "Fire", dot: "bg-red-600" },
  { name: "Code Silver", desc: "Active threat", dot: "bg-slate-500" },
  { name: "Lockdown", desc: "Secure doors", dot: "bg-orange-500" },
];

export const SEV: Record<Sev, { pill: string; bar: string; tile: string; glow: string }> = {
  critical: { pill: "text-red-700 bg-red-50 border-red-200", bar: "bg-red-500", tile: "bg-red-50 text-red-600 ring-red-200", glow: "shadow-[0_0_0_3px_rgba(239,68,68,.12)]" },
  high: { pill: "text-orange-700 bg-orange-50 border-orange-200", bar: "bg-orange-500", tile: "bg-orange-50 text-orange-600 ring-orange-200", glow: "" },
  medium: { pill: "text-amber-800 bg-amber-50 border-amber-200", bar: "bg-amber-400", tile: "bg-amber-50 text-amber-600 ring-amber-200", glow: "" },
  low: { pill: "text-sky-700 bg-sky-50 border-sky-200", bar: "bg-sky-500", tile: "bg-sky-50 text-sky-600 ring-sky-200", glow: "" },
};
export const STATUS: Record<Status, string> = {
  New: "bg-red-600 text-white border-red-600",
  Acknowledged: "bg-amber-50 text-amber-800 border-amber-200",
  Dispatched: "bg-sky-50 text-sky-700 border-sky-200",
  Resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "False alarm": "bg-slate-100 text-slate-600 border-slate-200",
};

export const FOCUS = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600";
export const CARD = "rounded-xl border border-slate-200 bg-white shadow-sm";

const isActive = (i: Inc) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";
const pad = (n: number) => String(n).padStart(2, "0");
export const age = (s: number) => {
  s = Math.max(0, Math.floor(s));
  return s < 3600 ? `${Math.floor(s / 60)}m ${pad(s % 60)}s` : `${Math.floor(s / 3600)}h ${pad(Math.floor(s / 60) % 60)}m`;
};

function inferType(i: Inc): IncType {
  if (i.type) return i.type;
  const t = i.title.toLowerCase();
  if (/infant|baby/.test(t)) return "infant";
  if (/flame|fire|smoke/.test(t)) return "fire";
  if (/duress|panic/.test(t)) return "duress";
  if (/camera|blocked|tamper/.test(t)) return "tamper";
  if (/bed/.test(t)) return "bedexit";
  if (/wander|boundary|elope/.test(t)) return "wandering";
  if (/fall|person down|down /.test(t)) return "fall";
  if (/altercation|violen|threat|aggress|argument|shov|voices/.test(t)) return "violence";
  if (/crowd|queue/.test(t)) return "crowd";
  if (/object|unattended|bag/.test(t)) return "object";
  return "restricted";
}

/* ------------------------------------------------------------------ */
/* Small UI pieces                                                     */
/* ------------------------------------------------------------------ */
export function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round"
      strokeLinejoin="round" className={className} aria-hidden dangerouslySetInnerHTML={{ __html: d }} />
  );
}
export const SevPill = ({ s }: { s: Sev }) => (
  <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold capitalize ${SEV[s].pill}`}>{s}</span>
);
export const StatusPill = ({ s }: { s: Status }) => (
  <span className={`rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${STATUS[s]}`}>{s}</span>
);
export const Chip = ({ children, on, onClick }: { children: ReactNode; on?: boolean; onClick?: () => void }) => {
  const base = "rounded-full border px-3 py-1 text-xs transition-colors";
  const tone = on
    ? "border-teal-600 bg-teal-600 font-medium text-white"
    : "border-slate-200 bg-white text-slate-600";
  return onClick ? (
    <button onClick={onClick} aria-pressed={!!on} className={`${base} ${tone} ${on ? "" : "hover:border-slate-300 hover:bg-slate-50"} ${FOCUS}`}>{children}</button>
  ) : (
    <span className={`${base} ${on ? tone : "border-slate-200 bg-slate-50 text-slate-600"}`}>{children}</span>
  );
};
function Tile({ label, value, sub, tone = "text-slate-900", accent }: { label: string; value: ReactNode; sub?: string; tone?: string; accent?: string }) {
  return (
    <div className={`${CARD} relative overflow-hidden px-4 py-3.5`}>
      <span className={`absolute inset-y-0 left-0 w-1 ${accent ?? "bg-transparent"}`} />
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={`mt-1 text-[28px] font-semibold leading-none tabular-nums tracking-tight ${tone}`}>{value}</p>
      <p className="mt-1.5 min-h-[1rem] text-xs text-slate-500">{sub}</p>
    </div>
  );
}
const Stat = ({ v, l }: { v: ReactNode; l: string }) => (
  <div><div className="text-xl font-semibold tabular-nums text-slate-900">{v}</div><div className="text-xs text-slate-500">{l}</div></div>
);
export const H2 = ({ children }: { children: ReactNode }) => (
  <h2 className="text-sm font-semibold text-slate-800">{children}</h2>
);
export const Btn = ({ children, onClick, kind = "default", sm }: { children: ReactNode; onClick: () => void; kind?: "default" | "pri" | "danger"; sm?: boolean }) => {
  const k = {
    default: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    pri: "border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:border-teal-700",
    danger: "border-red-200 bg-white text-red-700 hover:bg-red-50",
  }[kind];
  return <button onClick={onClick} className={`rounded-lg border font-medium shadow-sm transition-colors ${FOCUS} ${k} ${sm ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-sm"}`}>{children}</button>;
};

/* ------------------------------------------------------------------ */
/* CCTV-style incident frame (anonymous pose skeletons, no faces)      */
/* Kept dark on purpose: it reads as live video inside the white UI.   */
/* ------------------------------------------------------------------ */
function Person({ x, gy, s = 1.5, pose = "stand", ang = 0, col = "#7cf5e3" }: { x: number; gy: number; s?: number; pose?: "stand" | "up" | "carry" | "walk"; ang?: number; col?: string }) {
  const sh = [[-12, -76], [12, -76]], ha = [[-17, -44], [17, -44]];
  let el = [[-16, -60], [16, -60]];
  const kn = [[-7, -24], [7, -24]], ft = [[-9, 0], [9, 0]];
  if (pose === "up") { el[1] = [30, -84]; ha[1] = [40, -104]; }
  if (pose === "carry") { el = [[8, -62], [18, -62]]; ha[0] = [24, -54]; ha[1] = [26, -54]; }
  if (pose === "walk") { kn[0] = [-10, -24]; ft[0] = [-19, 0]; kn[1] = [10, -24]; ft[1] = [15, 0]; }
  const segs = [[[0, -82], [0, -48]], [sh[0], sh[1]], [sh[0], el[0]], [el[0], ha[0]], [sh[1], el[1]], [el[1], ha[1]], [[0, -48], kn[0]], [kn[0], ft[0]], [[0, -48], kn[1]], [kn[1], ft[1]]];
  return (
    <g transform={`translate(${x},${gy}) scale(${s}) rotate(${ang})`} stroke={col} strokeWidth={2.6} strokeLinecap="round" fill="none">
      <circle cx={0} cy={-92} r={8} />
      {segs.map((p, k) => <line key={k} x1={p[0][0]} y1={p[0][1]} x2={p[1][0]} y2={p[1][1]} />)}
    </g>
  );
}

export function Scene({ inc, type, frame }: { inc: Inc; type: IncType; frame: number }) {
  const f = frame;
  const conf = inc.confidence ?? 90;
  const sevc = { critical: "#ff4d5e", high: "#ff9a3d", medium: "#f2cf48", low: "#5aa9ff" }[inc.severity];
  const col = f === 0 ? "#2dd4bf" : sevc;
  const dark = type === "wandering" || type === "bedexit";
  const lab = (s: string) => (f === 0 ? "TRACKING" : s);
  const pick = <T,>(a: T[]) => a[f];
  let bg: ReactNode = null, fg: ReactNode = null;
  let box = [0, 0, 0, 0], label = "";
  const mono = { fontFamily: "ui-monospace, Menlo, monospace" };

  const PHOTOS: Partial<Record<IncType, string>> = {
    fall:     "/images/ICU Fall Detection Surveillance View.png",
    bedexit:  "/images/ICU Fall Detection Surveillance View.png",
    violence: "/images/ICU Surveillance_ Staff Intervene in Altercation.png",
    tamper:   "/images/ICU Camera Blocked Alert.png",
    fire:     "/images/CCTV Smoke Detection in ICU Ward.png",
    infant:   "/images/CCTV Hospital Exit with Infant Escort.png",
  };
  const photo = PHOTOS[type];

  if (type === "fall" || type === "bedexit") {
    if (!photo) bg = (<><rect x={60} y={238} width={190} height={46} rx={4} fill="#25374f" /><rect x={60} y={238} width={44} height={26} rx={4} fill="#32486a" /><path d="M330 90V300" stroke="#3a4f6e" strokeWidth={3} /><circle cx={330} cy={90} r={6} fill="#3a4f6e" /></>);
    if (type === "fall") {
      if (!photo) fg = <Person x={f === 2 ? 275 : 330} gy={320} s={1.7} ang={pick([0, 42, 90])} />;
      box = pick([[285, 140, 80, 185], [255, 200, 150, 125], [262, 282, 190, 48]]); label = lab(`FALL · ${conf}%`);
    } else {
      if (!photo) fg = f === 0 ? <Person x={70} gy={262} s={1.3} ang={90} /> : f === 1 ? <Person x={255} gy={288} s={1.5} ang={28} /> : <Person x={270} gy={320} s={1.7} />;
      box = pick([[60, 225, 190, 64], [205, 170, 90, 125], [225, 140, 90, 185]]); label = lab(`BED EXIT · ${conf}%`);
    }
  }
  if (type === "violence") {
    if (!photo) { bg = (<><rect x={40} y={250} width={150} height={14} fill="#25374f" /><rect x={460} y={250} width={150} height={14} fill="#25374f" /></>); fg = (<><Person x={260} gy={322} s={1.6} pose={f === 0 ? "stand" : "up"} /><Person x={f === 2 ? 385 : 350} gy={322} s={1.6} ang={pick([0, 12, 72])} /></>); }
    box = pick([[225, 150, 170, 180], [215, 150, 210, 180], [215, 150, 250, 185]]); label = lab(`AGGRESSION · ${conf}%`);
  }
  if (type === "restricted") {
    bg = (<><rect x={430} y={100} width={100} height={205} fill="#0b1018" stroke="#3a4f6e" strokeWidth={3} /><rect x={438} y={108} width={84} height={190} fill="#16222f" /><polygon points="410,305 560,305 610,355 360,355" fill="#ff4d5e" opacity={0.22} /><text x={486} y={95} fill="#ff9a9a" fontSize={11} textAnchor="middle" style={mono}>RESTRICTED</text></>);
    const x1 = pick([150, 380, 478]), x2 = pick([90, 330, 452]);
    fg = (<><Person x={x2} gy={325} s={1.45} pose="walk" /><Person x={x1} gy={325} s={1.5} pose="walk" /></>);
    box = [x2 - 30, 160, x1 - x2 + 90, 175]; label = lab(`2 ENTRIES / 1 ACCESS · ${conf}%`);
  }
  if (type === "infant") {
    if (!photo) { bg = (<><rect x={500} y={95} width={100} height={210} fill="#0b1018" stroke="#3a4f6e" strokeWidth={3} /><rect x={520} y={70} width={60} height={18} fill="#0d5a3a" /><text x={550} y={83} fill="#7dffb8" fontSize={12} textAnchor="middle" style={mono}>EXIT</text><path d="M440 215V360" stroke="#ff4d5e" strokeWidth={2} strokeDasharray="6 5" /><text x={440} y={205} fill="#ff9a9a" fontSize={10} textAnchor="middle" style={mono}>EXIT PERIMETER</text></>); const x = pick([110, 290, 415]); fg = (<><Person x={x} gy={325} s={1.55} pose="carry" /><ellipse cx={x + 50} cy={243} rx={15} ry={10} fill="#e9dcff" opacity={0.9} transform={`rotate(-18 ${x + 50} 243)`} /></>); }
    box = [pick([80, 260, 385]), 150, 115, 185]; label = lab(`INFANT NEAR EXIT · ${conf}%`);
  }
  if (type === "fire") {
    const g = pick([0.5, 1, 1.7]), sm = pick([0.18, 0.32, 0.5]);
    if (!photo) { bg = (<><rect x={300} y={250} width={280} height={22} fill="#2a3b55" /><rect x={300} y={272} width={280} height={88} fill="#1b2a40" /></>); fg = (<><ellipse cx={430} cy={200 - f * 40} rx={50 + f * 40} ry={34 + f * 28} fill="#8896a8" opacity={sm} /><ellipse cx={450} cy={150 - f * 30} rx={40 + f * 38} ry={26 + f * 22} fill="#8896a8" opacity={sm * 0.8} /><g transform={`translate(430,250) scale(${g})`}><path d="M0 0C-26-4-30-34-12-52-12-36 0-34 2-62 16-40 34-24 24-6 20 0 10 2 0 0z" fill="#ff7a1a" /><path d="M0 0C-12-3-14-20-4-32-2-22 4-20 6-34 14-22 20-12 12-2 8 1 4 2 0 0z" fill="#ffd34a" /></g><Person x={120} gy={325} s={1.5} pose="walk" /></>); }
    box = [395 - 14 * g, 250 - 80 * g, 70 + 28 * g, 90 * g]; label = lab(`FLAME · ${conf}%`);
  }
  if (type === "wandering") {
    bg = (<><rect x={520} y={100} width={90} height={205} fill="#05090f" stroke="#2f4260" strokeWidth={3} /><path d="M455 120V350" stroke="#2dd4bf" strokeWidth={2} strokeDasharray="7 6" /><text x={455} y={112} fill="#6ee7d6" fontSize={10} textAnchor="middle" style={mono}>WARD BOUNDARY</text></>);
    const x = pick([110, 270, 430]);
    fg = <Person x={x} gy={325} s={1.5} pose="walk" />; box = [x - 30, 160, 95, 175]; label = lab(`WANDERING · ${conf}%`);
  }
  if (type === "crowd") {
    const rng = (s: number): [number, number] => { const n = (s * 16807) % 2147483647; return [n, (n - 1) / 2147483646]; };
    const n = pick([8, 14, 22]);
    bg = <rect x={120} y={215} width={400} height={140} fill="none" stroke="#5aa9ff" strokeDasharray="6 5" />;
    const people = Array.from({ length: n }, (_, k) => {
      const [s1, px0] = rng(11 + k * 3); const px = 140 + px0 * 360;
      const [s2, py0] = rng(s1 + 1);     const py = 255 + py0 * 95;
      const [,    sc0] = rng(s2 + 1);     const sc = 0.5 + sc0 * 0.15;
      return <Person key={k} x={px} gy={py} s={sc} />;
    });
    fg = <>{people}</>;
    box = [120, 215, 400, 140]; label = lab(`OCCUPANCY ${n} / LIMIT 15`);
  }
  if (type === "duress") {
    bg = (<><rect x={60} y={250} width={170} height={14} fill="#25374f" /><rect x={480} y={120} width={100} height={185} fill="#0b1018" stroke="#3a4f6e" strokeWidth={3} /></>);
    fg = (<><Person x={280} gy={325} s={1.6} pose="up" /><Person x={f === 0 ? 460 : 370} gy={325} s={1.6} pose="walk" col="#ffb4bd" /></>);
    box = [250, 150, 230, 180]; label = lab(`DURESS SIGNAL · ${conf}%`);
  }
  if (type === "tamper") {
    if (!photo) fg = (<><rect width={640} height={360} fill="#05080d" opacity={pick([0.2, 0.7, 0.95])} />{f < 2 && <Person x={300} gy={325} s={1.5} pose="walk" />}</>);
    box = [20, 50, 600, 290]; label = lab(`VIEW BLOCKED · ${pick([8, 65, 92])}%`);
  }
  if (type === "object") {
    bg = (<><rect x={260} y={305} width={62} height={38} rx={4} fill="#4a3a28" stroke="#b08a52" /><path d="M276 305v-8h30v8" stroke="#b08a52" fill="none" /></>);
    fg = <Person x={pick([330, 430, 560])} gy={325} s={1.4} pose="walk" />;
    box = [255, 296, 75, 52]; label = lab(`UNATTENDED · ${f === 2 ? "5 MIN" : "WATCHING"}`);
  }

  return (
    <svg viewBox="0 0 640 360" className="block h-auto w-full" role="img" aria-label={`Incident frame, ${TYPES[type].label}, ${["5 seconds before", "event", "10 seconds after"][f]}`}>
      <defs><pattern id="scan" width={4} height={4} patternUnits="userSpaceOnUse"><rect width={4} height={1} fill="#000" /></pattern></defs>
      <g>
        {photo ? (
          <image href={photo} x={0} y={0} width={640} height={360} preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <rect width={640} height={360} fill={dark ? "#0a1019" : "#111b29"} />
            <rect width={640} height={210} fill={dark ? "#101926" : "#17243a"} />
            <rect y={210} width={640} height={150} fill={dark ? "#0b121c" : "#0f1823"} />
            <path d="M0 210H640" stroke="#2a3a50" />
            <path d="M80 210L-60 360M200 210L140 360M320 210V360M440 210L500 360M560 210L700 360" stroke="#1b2a3e" />
            {bg}
          </>
        )}
      </g>
      {fg}
      {photo && <rect width={640} height={360} fill="#000" opacity={0.35} />}
      {!photo && <rect width={640} height={360} fill="url(#scan)" opacity={0.5} />}
      {!photo && <rect x={box[0]} y={box[1]} width={box[2]} height={box[3]} fill="none" stroke={col} strokeWidth={2} />}
      {!photo && <rect x={box[0]} y={box[1] - 20} width={Math.min(label.length * 7.4 + 12, 300)} height={19} fill={col} />}
      {!photo && <text x={box[0] + 6} y={box[1] - 6} fontSize={11} fontWeight={500} fill="#06121c" style={mono}>{label}</text>}
      <text x={12} y={22} fontSize={12} fill="#d8e4f5" style={mono}>CAM {inc.camera} · {inc.zone.toUpperCase()}</text>
      <text x={12} y={347} fontSize={12} fill="#d8e4f5" style={mono}>{inc.time} ({["-5 s", "EVENT", "+10 s"][f]})</text>
      <circle cx={612} cy={18} r={5} fill="#ff4d5e" />
      <text x={598} y={22} fontSize={11} fill="#d8e4f5" textAnchor="end" style={mono}>CLIP</text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */
type Props = {
  /** Optional override. If omitted, the role comes from the "View as" dropdown (RoleProvider). */
  role?: Role;
  onViewMap?: (inc: Incident) => void;
  onGenerateReport?: (inc: Incident) => void;
};

export default function CommandCenter({ role: roleProp, onViewMap, onGenerateReport }: Props) {
  const { role: ctxRole } = useRole();
  const role: Role = roleProp ?? ctxRole;

  const nurse = role === "nurse";
  const canCodes = role === "operator" || role === "manager";
  const sevOrder = SEVERITY_ORDER as unknown as Record<string, number>;

  const [items, setItems] = useState<Inc[]>(() => INCIDENTS.map((i) => ({ ...i }) as unknown as Inc));
  const [log, setLog] = useState<Record<string, Entry[]>>({});
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const [resp, setResp] = useState<Record<string, string>>({});
  const [feed, setFeed] = useState<"active" | "all">("active");
  const [typeF, setTypeF] = useState<"" | "fall" | "violence">("");
  const [frame, setFrame] = useState(1);
  const [prevNurse, setPrevNurse] = useState(nurse);
  // Derive resets synchronously during render when role changes — no effect needed.
  let resolvedFrame = frame;
  let resolvedTypeF = typeF;
  if (prevNurse !== nurse) {
    setPrevNurse(nurse);
    resolvedFrame = 1;
    resolvedTypeF = "";
  }
  const [modal, setModal] = useState<{ name: string; desc: string } | null>(null);
  const [toast, setToast] = useState("");
  const [clock, setClock] = useState("");
  const [tick, setTick] = useState(0);
  const playRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const upd = () => { setClock(new Date().toLocaleTimeString("en-GB")); setTick((t) => t + 1); };
    upd();
    const t = setInterval(upd, 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => () => { if (playRef.current) clearInterval(playRef.current); }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const visible = (i: Inc) => !nurse || i.floor === 2 || (isActive(i) && ["fire", "infant"].includes(inferType(i)));
  const byPri = (a: Inc, b: Inc) =>
    Number(isActive(b)) - Number(isActive(a)) || sevOrder[a.severity] - sevOrder[b.severity] || a.minsAgo - b.minsAgo;

  const L = useMemo(() => items.filter(visible), [items, nurse]); // eslint-disable-line react-hooks/exhaustive-deps
  const A = L.filter(isActive);
  const cams = CAMERAS.filter((c: Camera) => !nurse || c.floor === 2);
  const onlineCams = cams.filter((c) => c.status === "online").length;
  const typeOf = (i: Inc) => inferType(i);
  const feedList = L.filter((i) => (feed === "all" || isActive(i)) && (!resolvedTypeF || typeOf(i) === resolvedTypeF)).sort(byPri);
  const away = nurse ? A.filter((i) => i.floor !== 2) : [];

  const [sel, setSel] = useState<string | null>(() => {
    const first = [...items].filter(isActive).sort(byPri)[0] ?? items[0];
    return first?.id ?? null;
  });

  // If the current selection is not visible for this role, derive a valid one.
  const validSel = useMemo(() => {
    if (!sel) return sel;
    const current = items.find((i) => i.id === sel);
    if (current && visible(current)) return sel;
    const vis = items.filter(visible);
    return (vis.filter(isActive).sort(byPri)[0] ?? vis[0])?.id ?? null;
  }, [sel, nurse, items]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = items.find((i) => i.id === validSel) ?? null;

  // When the role changes reset the filter chips. The selection is handled above via useMemo.

  const bedExits = L.filter((i) => typeOf(i) === "bedexit").length;
  const violenceEarly = L.filter((i) => typeOf(i) === "violence" && (i.level ?? (i.severity === "critical" ? 2 : i.severity === "high" ? 1 : 0)) <= 1).length;

  const stamp = () => clock || "now";
  const update = (id: string, patch: Partial<Inc>, text: string, who = "Operator") => {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    setLog((p) => ({ ...p, [id]: [...(p[id] ?? []), { time: stamp(), who, text }] }));
  };
  const respOf = (i: Inc) => resp[i.id] ?? i.responder ?? DEFAULT_RESPONDER[typeOf(i)];

  const act = (kind: "ack" | "dispatch" | "escalate" | "resolve" | "false" | "reopen", i: Inc) => {
    if (kind === "ack") update(i.id, { status: "Acknowledged" }, "Acknowledged.");
    if (kind === "dispatch") update(i.id, { status: "Dispatched", responder: respOf(i) }, `Dispatched ${respOf(i)}.`);
    if (kind === "escalate") update(i.id, { severity: "critical" }, "Escalated to critical. Manager notified.");
    if (kind === "resolve") update(i.id, { status: "Resolved" }, "Marked resolved.");
    if (kind === "false") update(i.id, { status: "False alarm" }, "Marked as false alarm. Feedback sent to AI tuning queue.");
    if (kind === "reopen") update(i.id, { status: "Acknowledged" }, "Reopened.");
  };

  const play = () => {
    if (playRef.current) clearInterval(playRef.current);
    setFrame(0);
    playRef.current = setInterval(() => {
      setFrame((f) => {
        if (f >= 2) { if (playRef.current) clearInterval(playRef.current); return 2; }
        return f + 1;
      });
    }, 900);
  };

  const pick = (id: string) => { setSel(id); setFrame(1); };

  /* ---------------- detail pane ----------------
     Rendered as a plain function (not a nested component) so the
     responder dropdown and scroll position survive the 1 s clock tick.
     Header and action bar are fixed; only the body scrolls. */
  const renderDetail = (i: Inc) => {
    const type = typeOf(i);
    const open = isActive(i);
    const conf = i.confidence ?? 90;
    const notified = i.notified ?? (i.severity === "critical" ? ["Console", "Mobile push", "Pager", "Overhead code"] : i.severity === "high" ? ["Console", "Mobile push", "Pager"] : ["Console", "Mobile push"]);
    const signals = i.signals ?? [`Confidence ${conf}%`, i.floorName, `Camera ${i.camera}`];
    const reason = i.reason ?? `The AI flagged a ${TYPES[type].label.toLowerCase()} event in ${i.zone} on ${i.floorName} with ${conf}% confidence.`;
    const timeline: Entry[] = [
      { time: i.time, who: "HospitalSense AI", text: `Event detected on camera ${i.camera}.` },
      { time: i.time, who: "System", text: `Alert created and routed: ${notified.join(", ")}.` },
      ...(i.timeline ?? []),
      ...(log[i.id] ?? []),
    ];
    const level = i.level ?? (i.severity === "critical" ? 2 : i.severity === "high" ? 1 : 0);
    const chk = checks[i.id] ?? [false, false, false, false];

    return (
      <div className={`${CARD} flex h-full min-h-0 flex-col overflow-hidden`}>
        {/* Header (fixed) */}
        <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl ring-1 ${SEV[i.severity].tile}`}>
              <Icon d={TYPES[type].icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold tracking-tight text-slate-900" title={i.title}>{i.title}</h2>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {TYPES[type].label} · {i.zone}, {i.floorName} · cam <span className="font-mono">{i.camera}</span> · <span className="font-mono">{i.id}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SevPill s={i.severity} /><StatusPill s={i.status} />
          </div>
        </div>

        {/* Body (scrolls) */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div>
            <div className="overflow-hidden rounded-xl bg-black ring-1 ring-slate-200">
              <Scene inc={i} type={type} frame={resolvedFrame} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-slate-500">Incident clip</span>
              {["−5 s", "Event", "+10 s"].map((l, n) => <Chip key={l} on={resolvedFrame === n} onClick={() => setFrame(n)}>{l}</Chip>)}
              <Btn sm onClick={play}>Play clip</Btn>
              <span className="flex-1" />
              <span className="text-xs tabular-nums text-slate-500">{open ? `${age(i.minsAgo * 60 + tick)} open` : `Closed · ${i.time}`}</span>
              <Btn sm onClick={() => setToast(`Evidence package ${i.id} ready: 15 s clip, 3 key frames, timeline and access log.`)}>Export evidence</Btn>
            </div>
          </div>

          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <section>
              <H2>AI assessment</H2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{reason}</p>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Confidence ${conf} percent`}>
                  <div className="h-full rounded-full bg-teal-500" style={{ width: `${conf}%` }} />
                </div>
                <span className="text-sm font-semibold tabular-nums text-slate-800">{conf}%</span>
              </div>
              <p className="mt-1 text-xs text-slate-400">Anonymous analysis, no facial recognition</p>
              <div className="mt-3 flex flex-wrap gap-1.5">{signals.map((s) => <Chip key={s}>{s}</Chip>)}</div>
              <p className="mt-3 text-xs text-slate-500"><span className="font-medium text-slate-600">Notified:</span> {notified.join(" · ")}</p>
            </section>
            <section>
              <H2>Timeline</H2>
              <ul className="ml-1.5 mt-3 border-l border-slate-200">
                {timeline.map((e, k) => (
                  <li key={k} className="relative pb-3.5 pl-4 text-sm text-slate-600 last:pb-0">
                    <span className="absolute -left-[4.5px] top-[7px] h-2 w-2 rounded-full bg-teal-500 ring-4 ring-white" />
                    <span className="font-mono text-xs text-slate-400">{e.time}</span> · <span className="font-medium text-slate-800">{e.who}</span><br />{e.text}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {type === "violence" && (
            <section>
              <H2>Escalation stage</H2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {STAGES.map((s, n) => (
                  <span key={s} className={`rounded-full px-3 py-1 text-xs ${n <= level ? `${STAGE_ON[level]} font-semibold` : "bg-slate-100 text-slate-500"}`}>{n + 1}. {s}</span>
                ))}
              </div>
              <p className="mt-2 text-xs text-slate-400">Earlier stages give staff time to step in before anyone is hurt.</p>
            </section>
          )}
          {type === "fall" && (
            <section>
              <H2>Post-fall checklist</H2>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {CHECKLIST.map((c, n) => (
                  <Chip key={c} on={chk[n]} onClick={() => setChecks((p) => { const a = [...(p[i.id] ?? [false, false, false, false])]; a[n] = !a[n]; return { ...p, [i.id]: a }; })}>{c}</Chip>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Action bar (fixed) */}
        <div className="flex flex-none flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          {open ? (
            <>
              {i.status === "New" && <Btn kind="pri" onClick={() => act("ack", i)}>Acknowledge</Btn>}
              <select value={respOf(i)} onChange={(e) => setResp((p) => ({ ...p, [i.id]: e.target.value }))} aria-label="Responder"
                className={`max-w-[12rem] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm ${FOCUS}`}>
                {RESPONDERS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <Btn kind="pri" onClick={() => act("dispatch", i)}>Dispatch</Btn>
              {i.severity !== "critical" && <Btn onClick={() => act("escalate", i)}>Escalate</Btn>}
              <Btn onClick={() => act("resolve", i)}>Resolve</Btn>
              <Btn kind="danger" onClick={() => act("false", i)}>False alarm</Btn>
            </>
          ) : (
            <Btn onClick={() => act("reopen", i)}>Reopen</Btn>
          )}
          <span className="flex-1" />
          <Btn sm onClick={() => (onViewMap ? onViewMap(i as unknown as Incident) : setToast("Open the Floor Map page to see this incident."))}>View on map</Btn>
          <Btn sm onClick={() => (onGenerateReport ? onGenerateReport(i as unknown as Incident) : setToast("Reports are available to managers and compliance."))}>Generate report</Btn>
        </div>
      </div>
    );
  };

  /* ---------------- render ---------------- */
  const floors = [{ n: 0, name: "Ground" }, { n: 1, name: "Level 1" }, { n: 2, name: "Level 2" }, { n: 3, name: "Level 3" }];

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{nurse ? "Level 2 unit alerts" : "Command Center"}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {nurse
              ? "Patient-safety alerts for ICU, Ward A, Ward B and Cardiac Step-down. Critical fire and infant alerts elsewhere appear here too."
              : "Live incident feed for St. Meridian Medical Center. Video is stored only for incidents."}
          </p>
        </div>
        {/* <div className="flex items-center gap-2.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 shadow-sm">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
          </span>
          <span className="text-xs font-medium text-slate-600">Live</span>
          <span className="font-mono text-sm tabular-nums text-slate-900" suppressHydrationWarning>{clock}</span>
        </div> */}
      </div>

      {away.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
          <b>Hospital-wide:</b> {away.map((i) => `${TYPES[typeOf(i)].label} on ${i.floorName} (${i.zone})`).join(" · ")}
        </div>
      )}

      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Open incidents" value={A.length} sub={`${A.filter((i) => i.status === "New").length} awaiting acknowledgement`} accent="bg-teal-500" />
        <Tile label="Falls open" value={A.filter((i) => typeOf(i) === "fall").length} sub={`${L.filter((i) => typeOf(i) === "fall").length} today`} accent="bg-sky-500" />
        {nurse
          ? <Tile label="Bed-exit warnings" value={bedExits} sub="Caught before a fall" accent="bg-violet-500" />
          : <Tile label="Violence open" value={A.filter((i) => typeOf(i) === "violence").length} sub={`${L.filter((i) => typeOf(i) === "violence").length} today`} tone="text-red-600" accent="bg-red-500" />}
        <Tile label="Median time to acknowledge" value="0:42" sub="Last 24 h, target 1:00" accent="bg-emerald-500" />
        <Tile label="Cameras online" value={<>{onlineCams} <span className="text-base font-normal text-slate-400">/ {cams.length}</span></>} sub={`${cams.length - onlineCams} need attention`} accent="bg-amber-400" />
      </div>

      {/* Insight panels */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className={`${CARD} p-4`}>
          <H2>Fall prevention and response</H2>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            <Stat v={bedExits} l="Bed-exit warnings, before a fall" />
            <Stat v="1m 10s" l="Avg time to reach patient" />
            <Stat v={14} l="Fall-risk beds watched" />
          </div>
        </div>
        <div className={`${CARD} p-4`}>
          <H2>{nurse ? "Level 2 right now" : "Violence and aggression"}</H2>
          <div className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
            {nurse ? (<><Stat v={4} l="Units covered" /><Stat v="7 / 8" l="Unit cameras online" /><Stat v={2} l="Nurses on call" /></>) : (<><Stat v={violenceEarly} l="Caught before physical contact" /><Stat v="ER Waiting" l="Hotspot today" /><Stat v="2m 05s" l="Avg time to officer on scene" /></>)}
          </div>
        </div>
      </div>

      {/* By floor: one card, four columns */}
      {!nurse && (
        <div className={`${CARD} grid grid-cols-2 divide-x divide-slate-100 overflow-hidden sm:grid-cols-4`}>
          {floors.map((f) => {
            const open = A.filter((i) => i.floor === f.n).length, total = L.filter((i) => i.floor === f.n).length;
            return (
              <div key={f.n} className="px-4 py-3">
                <div className="flex justify-between text-xs"><span className="font-medium text-slate-700">{f.name}</span><span className="tabular-nums text-slate-500">{open} open / {total}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${open ? "bg-teal-500" : "bg-slate-300"}`} style={{ width: `${total ? (open / total) * 100 : 0}%` }} /></div>
              </div>
            );
          })}
        </div>
      )}

      {/* Facility codes */}
      {canCodes && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium text-slate-500">Facility codes</span>
          {CODES.map((c) => (
            <button key={c.name} onClick={() => setModal({ name: c.name, desc: c.desc })}
              className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 ${FOCUS}`}>
              <span className={`h-2 w-2 rounded-full ${c.dot}`} />
              {c.name}<span className="font-normal text-slate-500">{c.desc}</span>
            </button>
          ))}
        </div>
      )}

      {/* Feed + detail: both cards share one fixed height on desktop */}
      <div className="grid gap-4 lg:h-[calc(100vh-3rem)] lg:min-h-[640px] lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        {/* Feed card */}
        <div className={`${CARD} flex max-h-[560px] min-h-0 flex-col overflow-hidden lg:h-full lg:max-h-none`}>
          <div className="flex flex-none flex-wrap items-center gap-2 border-b border-slate-100 p-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Feed filter">
              {([["active", "Open"], ["all", "All today"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setFeed(v)} aria-pressed={feed === v}
                  className={`rounded-md px-3 py-1 text-[13px] font-medium transition-colors ${FOCUS} ${feed === v ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
              ))}
            </div>
            {([["", "All types"], ["fall", "Falls"], ["violence", "Violence"]] as const).map(([v, l]) => (
              <Chip key={l} on={resolvedTypeF === v} onClick={() => setTypeF(v)}>{l}</Chip>
            ))}
          </div>

          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {feedList.length === 0 && <li className="p-10 text-center text-sm text-slate-500">No incidents match these filters.</li>}
            {feedList.map((i) => {
              const t = typeOf(i), on = sel === i.id, open = isActive(i);
              return (
                <li key={i.id}>
                  <button onClick={() => pick(i.id)} aria-pressed={on}
                    className={`relative flex w-full items-start gap-3 px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-500 ${on ? "bg-teal-50/70" : "hover:bg-slate-50"} ${open ? "" : "opacity-70"}`}>
                    <span className={`absolute inset-y-2 left-0 w-1 rounded-r ${on || open ? SEV[i.severity].bar : "bg-slate-200"}`} />
                    <span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ring-1 ${SEV[i.severity].tile}`}>
                      <Icon d={TYPES[t].icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold leading-snug text-slate-900">{i.title}</span>
                        <span className="flex-none whitespace-nowrap pt-0.5 text-[11px] tabular-nums text-slate-400">{open ? age(i.minsAgo * 60 + tick) : i.time}</span>
                      </span>
                      <span className="mt-0.5 block break-words text-xs leading-snug text-slate-500">{i.zone} · {i.floorName} · <span className="font-mono">{i.id}</span></span>
                      <span className="mt-2 flex flex-wrap gap-1.5"><SevPill s={i.severity} /><StatusPill s={i.status} /></span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Detail card */}
        <div className="min-h-0 lg:h-full">
          {cur ? renderDetail(cur) : (
            <div className={`${CARD} grid h-full min-h-[240px] place-items-center p-10 text-center text-sm text-slate-500`}>
              Select an incident to see the AI assessment, evidence and response actions.
            </div>
          )}
        </div>
      </div>

      {/* Code confirmation modal */}
      {modal && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
          <div role="dialog" aria-modal="true" aria-label={`Activate ${modal.name}`} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-slate-900">Activate {modal.name}?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {modal.desc}. This pages the overhead system, alerts the response team on every channel and, for Lockdown, secures controlled doors. Every activation is logged.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Btn onClick={() => setModal(null)}>Cancel</Btn>
              <button onClick={() => { const n = modal.name; setModal(null); setToast(`${n} activated. Response team notified.`); }}
                className={`rounded-lg border border-red-600 bg-red-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 ${FOCUS}`}>
                Activate {modal.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}