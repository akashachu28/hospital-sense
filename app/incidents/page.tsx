"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { INCIDENTS, SEVERITY_ORDER, TYPE_LABEL, type Incident } from "@/lib/data";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import {
  Scene, Icon, SevPill, StatusPill, Chip, Btn, H2,
  TYPES, SEV, RESPONDERS, DEFAULT_RESPONDER, STAGES, STAGE_ON, CHECKLIST, FOCUS, CARD, age,
  type Inc, type Entry,
} from "@/components/CommandCenter";

type Role = "operator" | "nurse" | "manager" | "admin";
type Scope = "" | "open" | "closed";

const isActive = (i: Inc) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";

type Props = {
  role?: Role;
  onViewMap?: (inc: Incident) => void;
  onGenerateReport?: (inc: Incident) => void;
};

/** Quiet KPI tile: just a label and a number. */
function Stat({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div className={`${CARD} px-4 py-3.5`}>
      <p className="flex items-center gap-2 text-xs font-medium text-slate-500"><span className={`h-1.5 w-1.5 rounded-full ${dot}`} />{label}</p>
      <p className="mt-1.5 text-3xl font-semibold tabular-nums tracking-tight text-slate-900">{value}</p>
    </div>
  );
}

export default function IncidentsPage({ role = "operator", onViewMap, onGenerateReport }: Props) {
  const nurse = role === "nurse";

  const [items, setItems] = useState<Inc[]>(() => INCIDENTS.map((i) => ({ ...i })));
  const [log, setLog] = useState<Record<string, Entry[]>>({});
  const [checks, setChecks] = useState<Record<string, boolean[]>>({});
  const [resp, setResp] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [scope, setScope] = useState<Scope>("");
  const [typeF, setTypeF] = useState("");
  const [frame, setFrame] = useState(1);
  const [toast, setToast] = useState("");
  const [clock, setClock] = useState("");
  const [tick, setTick] = useState(0);
  const playRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Nurses only see Level 2, plus open fire / infant alerts anywhere.
  const visible = (i: Inc) => !nurse || i.floor === 2 || (isActive(i) && (i.type === "fire" || i.type === "infant"));
  const pool = useMemo(() => items.filter(visible), [items, nurse]); // eslint-disable-line react-hooks/exhaustive-deps

  const [sel, setSel] = useState<string | null>(() => {
    const first = [...INCIDENTS].filter((i) => isActive(i as Inc))
      .sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.minsAgo - b.minsAgo)[0] ?? INCIDENTS[0];
    return first?.id ?? null;
  });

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

  const needle = q.trim().toLowerCase();
  // Search + type apply to the tab counts; the tab itself only narrows the list.
  const base = pool.filter((i) => (!typeF || i.type === typeF) && (!needle || `${i.id} ${i.title} ${i.zone}`.toLowerCase().includes(needle)));
  const rows = base.filter((i) => !scope || (scope === "open" ? isActive(i) : !isActive(i))).sort((a, b) => a.minsAgo - b.minsAgo);
  const counts: Record<Scope, number> = { "": base.length, open: base.filter(isActive).length, closed: base.filter((i) => !isActive(i)).length };

  const uniqueTypes = useMemo(() => [...new Set(INCIDENTS.map((i) => i.type))], []);
  const cur = pool.find((i) => i.id === sel) ?? null;

  const openAll = pool.filter(isActive);
  const stats = {
    open: openAll.length,
    critical: openAll.filter((i) => i.severity === "critical").length,
    awaiting: openAll.filter((i) => i.status === "New").length,
    closed: pool.length - openAll.length,
  };

  const update = (id: string, patch: Partial<Inc>, text: string) => {
    setItems((p) => p.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    setLog((p) => ({ ...p, [id]: [...(p[id] ?? []), { time: clock || "now", who: "Operator", text }] }));
  };
  const respOf = (i: Inc) => resp[i.id] ?? i.responder ?? DEFAULT_RESPONDER[i.type];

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

  const pickIncident = (id: string) => { setSel(id); setFrame(1); };

  /* ---------------- detail pane (plain function, not a nested component) ---------------- */
  const renderDetail = (i: Inc) => {
    const type = i.type as import("@/lib/data").IncidentType;
    const open = isActive(i);
    const conf = i.confidence ?? 90;
    const notified = i.notified ?? (i.severity === "critical" ? ["Console", "Mobile push", "Pager", "Overhead code"] : i.severity === "high" ? ["Console", "Mobile push", "Pager"] : ["Console", "Mobile push"]);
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
                <span className="font-mono">{i.id}</span> · {TYPE_LABEL[type]} · {i.zone}, {i.floorName} · cam <span className="font-mono">{i.camera}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <SevPill s={i.severity} /><StatusPill s={i.status} />
          </div>
        </div>

        {/* Body (scrolls) */}
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <div>
            <div className="overflow-hidden rounded-xl bg-black ring-1 ring-slate-200">
              <Scene inc={i} type={type} frame={frame} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {["−5 s", "Event", "+10 s"].map((l, n) => <Chip key={l} on={frame === n} onClick={() => setFrame(n)}>{l}</Chip>)}
              <Btn sm onClick={play}>Play clip</Btn>
              <span className="flex-1" />
              <span className="text-xs tabular-nums text-slate-500">{open ? `${age(i.minsAgo * 60 + tick)} open` : `Closed · ${i.time}`}</span>
              <Btn sm onClick={() => setToast(`Evidence package ${i.id} ready: 15 s clip, 3 key frames, timeline and access log.`)}>Export evidence</Btn>
            </div>
          </div>

          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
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
                {STAGES.map((s: string, n: number) => (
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
                {CHECKLIST.map((c: string, n: number) => (
                  <Chip key={c} on={chk[n]} onClick={() => setChecks((p) => { const a = [...(p[i.id] ?? [false, false, false, false])]; a[n] = !a[n]; return { ...p, [i.id]: a }; })}>{c}</Chip>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Actions (fixed) */}
        <div className="flex flex-none flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
          {open ? (
            <>
              {i.status === "New" && <Btn kind="pri" onClick={() => act("ack", i)}>Acknowledge</Btn>}
              <select value={respOf(i)} onChange={(e) => setResp((p) => ({ ...p, [i.id]: e.target.value }))} aria-label="Responder"
                className={`max-w-[12rem] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm ${FOCUS}`}>
                {[...new Set([respOf(i), ...RESPONDERS])].map((r) => <option key={r}>{r}</option>)}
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
  return (
    <div className="mx-auto max-w-7xl space-y-6 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-1 text-sm text-slate-500">Evidence, response and outcome for every alert.</p>
        </div>
        
      </div>

      {/* At-a-glance numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open" value={stats.open} dot="bg-teal-500" />
        <Stat label="Critical" value={stats.critical} dot="bg-red-500" />
        <Stat label="Awaiting acknowledgement" value={stats.awaiting} dot="bg-amber-400" />
        <Stat label="Closed" value={stats.closed} dot="bg-slate-300" />
      </div>

      {/* List + detail: both cards share one fixed height on desktop */}
      <div className="grid gap-4 lg:h-[calc(100vh-21rem)] lg:min-h-[600px] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* List card */}
        <div className={`${CARD} flex max-h-[520px] min-h-0 flex-col overflow-hidden lg:h-full lg:max-h-none`}>
          <div className="flex-none space-y-3 border-b border-slate-100 p-3">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden>
                  <circle cx="9" cy="9" r="5.5" /><path d="M13.5 13.5L17 17" />
                </svg>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search incidents" aria-label="Search incidents"
                  className={`w-full rounded-lg border border-transparent bg-slate-100 py-1.5 pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 hover:bg-slate-200/60 focus:bg-white ${FOCUS}`} />
              </div>
              <select value={typeF} onChange={(e) => setTypeF(e.target.value)} aria-label="Filter by type"
                className={`max-w-[9.5rem] rounded-lg border border-transparent bg-slate-100 px-2.5 py-1.5 text-sm text-slate-700 hover:bg-slate-200/60 ${FOCUS}`}>
                <option value="">All types</option>
                {uniqueTypes.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
              </select>
            </div>
            <div className="flex gap-1" role="group" aria-label="Status filter">
              {([["", "All"], ["open", "Open"], ["closed", "Closed"]] as [Scope, string][]).map(([v, l]) => (
                <button key={l} onClick={() => setScope(v)} aria-pressed={scope === v}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium transition-colors ${FOCUS} ${scope === v ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"}`}>
                  {l}<span className={`text-xs tabular-nums ${scope === v ? "text-slate-300" : "text-slate-400"}`}>{counts[v]}</span>
                </button>
              ))}
            </div>
          </div>

          <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {rows.map((i) => {
              const on = cur?.id === i.id, open = isActive(i);
              return (
                <li key={i.id}>
                  <button onClick={() => pickIncident(i.id)} aria-pressed={on}
                    className={`relative flex w-full items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-500 ${on ? "bg-teal-50/70" : "hover:bg-slate-50"} ${open ? "" : "opacity-70"}`}>
                    {on && <span className="absolute inset-y-2 left-0 w-0.5 rounded-r bg-teal-500" />}
                    <span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ring-1 ${SEV[i.severity].tile}`}>
                      <Icon d={TYPES[i.type].icon} className="h-4 w-4" />
                      <span className="sr-only">{i.severity} severity</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-slate-900">{i.title}</span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500"><span className="font-mono">{i.id}</span> · {i.zone} · {i.floorName}</span>
                    </span>
                    <span className="flex flex-none flex-col items-end gap-1">
                      <StatusPill s={i.status} />
                      <span className="text-[11px] tabular-nums text-slate-400">{open ? age(i.minsAgo * 60 + tick) : i.time}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {rows.length === 0 && <li className="p-10 text-center text-sm text-slate-500">No incidents match these filters.</li>}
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

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}