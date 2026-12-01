"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { INCIDENTS, CAMERAS, SEVERITY_ORDER, TYPE_LABEL, type Incident } from "@/lib/data";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import {
  Scene, Icon, SevPill, StatusPill, Chip, Btn, H2,
  TYPES, SEV, RESPONDERS, DEFAULT_RESPONDER, FOCUS, CARD, age,
  type Inc, type Entry,
} from "@/components/CommandCenter";

type Role = "operator" | "nurse" | "manager" | "admin";

/* [room name, restricted zone?] — six rooms per floor, laid out 3 over 3 */
const FLOORS: { n: number; name: string; rooms: [string, boolean][] }[] = [
  { n: 0, name: "Ground", rooms: [["ER Waiting", false], ["Main Entrance", false], ["Pharmacy", true], ["Ambulance Bay", false], ["Radiology", false], ["Registration", false]] },
  { n: 1, name: "Level 1", rooms: [["Maternity Ward", false], ["NICU", true], ["Operating Theatres", true], ["Recovery", false], ["Stairwell B Exit", false], ["Cafeteria", false]] },
  { n: 2, name: "Level 2", rooms: [["ICU", false], ["Ward A", false], ["Ward B", false], ["Cardiac Step-down", false], ["Family Lounge", false], ["Nurse Station", false]] },
  { n: 3, name: "Level 3", rooms: [["Pediatrics", false], ["Behavioral Health", false], ["Server Room", true], ["Admin Offices", false], ["Staff Pantry", false], ["Rooftop Access", true]] },
];

const roomRect = (i: number) =>
  i < 3 ? { x: 20 + i * 270, y: 24, w: 250, h: 150 } : { x: 20 + (i - 3) * 270, y: 266, w: 250, h: 150 };

const HOT: Record<string, { stroke: string; fill: string }> = {
  critical: { stroke: "#ef4444", fill: "#fef2f2" },
  high: { stroke: "#f97316", fill: "#fff7ed" },
  medium: { stroke: "#f59e0b", fill: "#fffbeb" },
  low: { stroke: "#0ea5e9", fill: "#f0f9ff" },
};
const CAM_COLOR: Record<string, string> = { online: "#14b8a6", degraded: "#f59e0b", offline: "#ef4444" };

const isActive = (i: Inc) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";

type Props = {
  role?: Role;
  onGenerateReport?: (inc: Incident) => void;
};

/* ------------------------------------------------------------------ */
/* Small pieces (same look as the Operations page)                     */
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
const Kpis = ({ children }: { children: ReactNode }) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
const Panel = ({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) => (
  <div className={`${CARD} p-4 ${className}`}>{title && <div className="mb-3"><H2>{title}</H2></div>}{children}</div>
);

export default function MapPage({ role = "operator", onGenerateReport }: Props) {
  const nurse = role === "nurse";

  const [items, setItems] = useState<Inc[]>(() => INCIDENTS.map((i) => ({ ...i })));
  const [log, setLog] = useState<Record<string, Entry[]>>({});
  const [resp, setResp] = useState<Record<string, string>>({});
  const [frame, setFrame] = useState(1);
  const [toast, setToast] = useState("");
  const [clock, setClock] = useState("");
  const [tick, setTick] = useState(0);
  const playRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const visible = (i: Inc) => !nurse || i.floor === 2 || (isActive(i) && (i.type === "fire" || i.type === "infant"));
  const openAll = useMemo(() => items.filter(visible).filter(isActive), [items, nurse]); // eslint-disable-line react-hooks/exhaustive-deps
  const byPri = (a: Inc, b: Inc) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.minsAgo - b.minsAgo;

  // Open on the floor of the most urgent open incident (Level 2 for nurses).
  const [floor, setFloor] = useState<number>(() => {
    if (nurse) return 2;
    const top = [...INCIDENTS].filter((i) => isActive(i as Inc)).sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.minsAgo - b.minsAgo)[0];
    return top?.floor ?? 0;
  });
  const [sel, setSel] = useState<string | null>(null);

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

  const F = FLOORS[floor];
  const onFloor = openAll.filter((i) => i.floor === floor).sort(byPri);
  const cur = onFloor.find((i) => i.id === sel) ?? onFloor[0] ?? null;
  const cams = CAMERAS.filter((c) => c.floor === floor);
  const camCount = (s: string) => cams.filter((c) => c.status === s).length;
  const criticalCount = onFloor.filter((i) => i.severity === "critical").length;
  const attention = camCount("degraded") + camCount("offline");

  const update = (id: string, patch: Partial<Inc>, text: string) => {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    setLog((p) => ({ ...p, [id]: [...(p[id] ?? []), { time: clock || "now", who: "Operator", text }] }));
  };
  const respOf = (i: Inc) => resp[i.id] ?? i.responder ?? DEFAULT_RESPONDER[i.type];
  const act = (kind: "ack" | "dispatch" | "escalate" | "resolve" | "false", i: Inc) => {
    if (kind === "ack") update(i.id, { status: "Acknowledged" }, "Acknowledged.");
    if (kind === "dispatch") update(i.id, { status: "Dispatched", responder: respOf(i) }, `Dispatched ${respOf(i)}.`);
    if (kind === "escalate") update(i.id, { severity: "critical" }, "Escalated to critical. Manager notified.");
    if (kind === "resolve") update(i.id, { status: "Resolved" }, "Marked resolved.");
    if (kind === "false") update(i.id, { status: "False alarm" }, "Marked as false alarm. Feedback sent to AI tuning queue.");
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
  const pickIncident = (id: string) => { setSel(id); setFrame(1); };

  /* ---------------- floor plan ---------------- */
  const hotFor = (zone: string) => onFloor.filter((i) => i.zone === zone).sort(byPri)[0];

  const plan = () => {
    const counts: Record<string, number> = {};
    return (
      <svg viewBox="0 0 810 440" className="block h-auto w-full rounded-lg" role="img" aria-label={`${F.name} floor plan`}>
        <rect width={810} height={440} fill="#f8fafc" />
        <rect x={20} y={186} width={770} height={68} rx={6} fill="#eef2f6" />
        <text x={405} y={224} textAnchor="middle" fontSize={11} fill="#94a3b8" fontFamily="ui-monospace, Menlo, monospace" letterSpacing={2}>CORRIDOR</text>

        {F.rooms.map(([name, restricted], i) => {
          const g = roomRect(i), hot = hotFor(name);
          return (
            <g key={name} className={hot ? "cursor-pointer" : undefined} onClick={hot ? () => pickIncident(hot.id) : undefined}>
              <rect x={g.x} y={g.y} width={g.w} height={g.h} rx={8}
                fill={hot ? HOT[hot.severity].fill : "#ffffff"}
                stroke={hot ? HOT[hot.severity].stroke : restricted ? "#94a3b8" : "#cbd5e1"}
                strokeWidth={hot ? 2.5 : 1.5} strokeDasharray={restricted && !hot ? "5 4" : undefined} />
              <text x={g.x + 14} y={g.y + 28} fontSize={13} fontWeight={600} fill="#334155" fontFamily="system-ui, sans-serif">{name}</text>
              {restricted && <text x={g.x + 14} y={g.y + 44} fontSize={10} fill="#64748b" fontFamily="ui-monospace, Menlo, monospace" letterSpacing={0.5}>RESTRICTED ZONE</text>}
            </g>
          );
        })}

        {/* cameras: room cameras sit in the room's top-right corner, corridor cameras in the strip */}
        {cams.map((c) => {
          const idx = F.rooms.findIndex((r) => r[0] === c.zone);
          let cx: number, cy: number;
          if (idx >= 0) { const g = roomRect(idx); cx = g.x + g.w - 18; cy = g.y + 18; }
          else { cx = c.id.endsWith("C1") ? 200 : 600; cy = 220; }
          return (
            <g key={c.id}>
              <title>{`${c.id} · ${c.status}`}</title>
              <rect x={cx - 5} y={cy - 5} width={10} height={10} rx={2} fill={CAM_COLOR[c.status]} />
            </g>
          );
        })}

        {/* incident pins */}
        {onFloor.map((a) => {
          const idx = F.rooms.findIndex((r) => r[0] === a.zone);
          if (idx < 0) return null;
          const g = roomRect(idx), n = (counts[a.zone] = counts[a.zone] ?? 0);
          counts[a.zone]++;
          const cx = g.x + g.w / 2 + n * 34 - 10, cy = g.y + g.h / 2 + 18, c = HOT[a.severity].stroke, on = cur?.id === a.id;
          return (
            <g key={a.id} className={`cursor-pointer ${FOCUS}`} tabIndex={0} role="button" aria-label={a.title}
              onClick={(e) => { e.stopPropagation(); pickIncident(a.id); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pickIncident(a.id); } }}>
              <circle cx={cx} cy={cy} r={14} fill={c} className="origin-center animate-ping [transform-box:fill-box] motion-reduce:animate-none" opacity={0.5} />
              <circle cx={cx} cy={cy} r={on ? 18 : 15} fill={c} stroke="#ffffff" strokeWidth={3} />
              <svg x={cx - 9} y={cy - 9} width={18} height={18} viewBox="0 0 20 20" fill="none" stroke={a.severity === "medium" ? "#1e293b" : "#ffffff"}
                strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: TYPES[a.type].icon }} />
            </g>
          );
        })}
      </svg>
    );
  };

  /* ---------------- detail: static header + scrolling body + static actions ---------------- */
  const renderDetail = (i: Inc) => {
    const conf = i.confidence ?? 90;
    const notified = i.notified ?? (i.severity === "critical" ? ["Console", "Mobile push", "Pager", "Overhead code"] : i.severity === "high" ? ["Console", "Mobile push", "Pager"] : ["Console", "Mobile push"]);
    const last = [...(log[i.id] ?? [])].slice(-3);

    return (
      <div className={`${CARD} flex min-h-0 flex-1 flex-col overflow-hidden`}>
        {/* Header (fixed) */}
        <div className="flex flex-none flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className={`grid h-10 w-10 flex-none place-items-center rounded-xl ring-1 ${SEV[i.severity].tile}`}>
              <Icon d={TYPES[i.type].icon} className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold tracking-tight text-slate-900" title={i.title}>{i.title}</h2>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                <span className="font-mono">{i.id}</span> · {TYPE_LABEL[i.type]} · {i.zone} · cam <span className="font-mono">{i.camera}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SevPill s={i.severity} /><StatusPill s={i.status} />
          </div>
        </div>

        {/* Body (scrolls) */}
        <div className="max-h-[480px] min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 lg:max-h-none">
          <div>
            <div className="overflow-hidden rounded-xl bg-black ring-1 ring-slate-200">
              <Scene inc={i} type={i.type} frame={frame} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {["−5 s", "Event", "+10 s"].map((l, n) => <Chip key={l} on={frame === n} onClick={() => setFrame(n)}>{l}</Chip>)}
              <Btn sm onClick={play}>Play clip</Btn>
              <span className="flex-1" />
              <span className="text-xs tabular-nums text-slate-500">{age(i.minsAgo * 60 + tick)} open</span>
            </div>
          </div>

          <section>
            <H2>AI assessment</H2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{i.reason}</p>
            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`Confidence ${conf} percent`}>
                <div className="h-full rounded-full bg-teal-500" style={{ width: `${conf}%` }} />
              </div>
              <span className="text-sm font-semibold tabular-nums text-slate-800">{conf}%</span>
            </div>
            <p className="mt-1 text-xs text-slate-400">Anonymous analysis, no facial recognition</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{i.signals.map((s: string) => <Chip key={s}>{s}</Chip>)}</div>
            <p className="mt-3 text-xs text-slate-500"><span className="font-medium text-slate-600">Notified:</span> {notified.join(" · ")}</p>
            {last.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                {last.map((e, k) => <li key={k}><span className="font-mono text-slate-400">{e.time}</span> · {e.text}</li>)}
              </ul>
            )}
          </section>
        </div>

        {/* Actions (fixed) */}
        <div className="flex flex-none flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          {i.status === "New" && <Btn kind="pri" onClick={() => act("ack", i)}>Acknowledge</Btn>}
          <select value={respOf(i)} onChange={(e) => setResp((p) => ({ ...p, [i.id]: e.target.value }))} aria-label="Responder"
            className={`max-w-[12rem] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm ${FOCUS}`}>
            {[...new Set([respOf(i), ...RESPONDERS])].map((r) => <option key={r}>{r}</option>)}
          </select>
          <Btn kind="pri" onClick={() => act("dispatch", i)}>Dispatch</Btn>
          {i.severity !== "critical" && <Btn onClick={() => act("escalate", i)}>Escalate</Btn>}
          <Btn onClick={() => act("resolve", i)}>Resolve</Btn>
          <Btn kind="danger" onClick={() => act("false", i)}>False alarm</Btn>
          <span className="flex-1" />
          <Btn sm onClick={() => (onGenerateReport ? onGenerateReport(i as unknown as Incident) : setToast("Reports are available to managers and compliance."))}>Generate report</Btn>
        </div>
      </div>
    );
  };

  /* ---------------- render ---------------- */
  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Floor Map</h1>
          <p className="mt-1 text-sm text-slate-500">Open incidents and camera status by floor.</p>
        </div>
        
      </div>

      {/* Floor selector — scrolls sideways on small screens instead of wrapping or clipping */}
      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="inline-flex min-w-max rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Floor">
          {FLOORS.map((f) => {
            const n = openAll.filter((i) => i.floor === f.n).length, on = floor === f.n;
            return (
              <button key={f.n} onClick={() => setFloor(f.n)} aria-pressed={on}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors ${FOCUS} ${on ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>
                {f.name}
                {n > 0 && <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none ${on ? "bg-red-500 text-white" : "bg-red-100 text-red-600"}`}>{n}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI tiles */}
      <Kpis>
        <Tile label="Open incidents" value={onFloor.length} sub={`On ${F.name}`} />
        <Tile label="Critical" value={criticalCount} sub={criticalCount ? "Needs immediate action" : "None right now"} crit={criticalCount > 0} accent="bg-emerald-500" />
        <Tile label="Cameras online" value={`${camCount("online")} / ${cams.length}`} sub="Streaming normally" />
        <Tile label="Cameras needing attention" value={attention} sub={`${camCount("degraded")} degraded · ${camCount("offline")} offline`} crit={camCount("offline") > 0} accent="bg-amber-400" />
      </Kpis>

      {/* Plan + right column. On desktop the right column has a fixed height:
          the incident list is a short scroll area, the detail card fills the rest. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {/* Plan */}
        <Panel title={`${F.name} floor plan`}>
          {plan()}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
            {(["critical", "high", "medium", "low"] as const).map((s) => (
              <span key={s} className="flex items-center gap-1.5 capitalize"><i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: HOT[s].stroke }} />{s}</span>
            ))}
            <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CAM_COLOR.online }} />Camera online ({camCount("online")})</span>
            <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CAM_COLOR.degraded }} />Degraded ({camCount("degraded")})</span>
            <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: CAM_COLOR.offline }} />Offline ({camCount("offline")})</span>
            <span className="flex items-center gap-1.5"><i className="inline-block h-2.5 w-4 rounded-sm border border-dashed border-slate-400" />Restricted zone</span>
          </div>
        </Panel>

        {/* Open incidents + detail */}
        <div className="flex flex-col gap-3 lg:h-[calc(100vh-17rem)] lg:min-h-[620px]">
          {onFloor.length === 0 ? (
            <div className={`${CARD} p-10 text-center text-sm text-slate-500`}>No open incidents on {F.name}.</div>
          ) : (
            <div className="flex max-h-44 flex-none flex-col gap-2 overflow-y-auto p-0.5">
              {onFloor.map((i) => {
                const on = cur?.id === i.id;
                return (
                  <button key={i.id} onClick={() => pickIncident(i.id)} aria-pressed={on}
                    className={`grid w-full shrink-0 grid-cols-[4px_minmax(0,1fr)] gap-3 overflow-hidden rounded-xl border bg-white py-2.5 pr-3 text-left shadow-sm transition-colors ${FOCUS} ${on ? "border-teal-600 bg-teal-50/50 ring-1 ring-teal-600" : "border-slate-200 hover:border-slate-300"}`}>
                    <span className={`rounded-r ${SEV[i.severity].bar}`} />
                    <span className="flex min-w-0 items-start gap-2.5">
                      <span className={`grid h-8 w-8 flex-none place-items-center rounded-lg ring-1 ${SEV[i.severity].tile}`}><Icon d={TYPES[i.type].icon} className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-sm font-semibold leading-snug text-slate-900">{i.title}</span>
                          <span className="flex-none whitespace-nowrap pt-0.5 text-xs tabular-nums text-slate-500">{age(i.minsAgo * 60 + tick)}</span>
                        </span>
                        <span className="mt-0.5 block break-words text-xs text-slate-500">{i.zone} · <span className="font-mono">{i.id}</span></span>
                        <span className="mt-1.5 flex flex-wrap gap-1.5"><SevPill s={i.severity} /><StatusPill s={i.status} /></span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {cur && renderDetail(cur)}
        </div>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}