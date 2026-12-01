"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { INCIDENTS, SEVERITY_ORDER } from "@/lib/data";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { Btn, TYPES, FOCUS, CARD, age, type Inc } from "@/components/CommandCenter";

/* Which role is viewing this page. Nurses only see Level 2, plus open fire / infant alerts.
   Kept as a constant (not a prop) so this file stays a valid Next.js page. */
const ROLE: "operator" | "nurse" | "manager" | "admin" = "manager" as "operator" | "nurse" | "manager" | "admin";

type TypeKey = keyof typeof TYPES;
type Section = { h: string; p?: string; ul?: string[] };
type Report = { title: string; secs: Section[] };
type Kind = "shift" | "inc";
type ShiftKey = "live" | "night" | "eve";
type Phase = "idle" | "busy" | "done";

const sevOrder = SEVERITY_ORDER as unknown as Record<string, number>;
const isActive = (i: Inc) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched";
const typeOf = (i: Inc): TypeKey => (i.type ?? "restricted") as TypeKey;
const label = (i: Inc) => TYPES[typeOf(i)].label;
const visible = (i: Inc) => ROLE !== "nurse" || i.floor === 2 || (isActive(i) && (typeOf(i) === "fire" || typeOf(i) === "infant"));
const byPri = (a: Inc, b: Inc) => sevOrder[a.severity] - sevOrder[b.severity] || a.minsAgo - b.minsAgo;
const hm = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

const notifiedOf = (i: Inc) =>
  i.notified ?? (i.severity === "critical" ? ["Console", "Mobile push", "Pager", "Overhead code"] : i.severity === "high" ? ["Console", "Mobile push", "Pager"] : ["Console", "Mobile push"]);
const levelOf = (i: Inc) => i.level ?? (i.severity === "critical" ? 2 : i.severity === "high" ? 1 : 0);

/* Earlier shifts are fixed samples, as in the prototype. */
const CANNED: Record<"night" | "eve", { t: string; n: number; c: number; f: number; top: string; items: string[] }> = {
  night: {
    t: "Night shift · 23:00–07:00 (Nov 30)", n: 8, c: 1, f: 1, top: "Behavioral Health",
    items: [
      "INC-2029 Wandering, Behavioral Health, 02:14: resident redirected within 2 minutes.",
      "INC-2031 Smoke near Staff Pantry, 05:40: false alarm caused by toaster, no action.",
      "One critical: Fall in Ward B at 03:26, resolved with no injury.",
    ],
  },
  eve: {
    t: "Evening shift · 15:00–23:00 (Nov 29)", n: 11, c: 2, f: 2, top: "ER Waiting",
    items: [
      "INC-2011 Violence, ER Waiting, 19:48: Security Team A separated parties in 90 seconds.",
      "INC-2015 Restricted-area tailgating at Pharmacy, 21:05: staff re-trained on door etiquette.",
      "Two false alarms from lighting changes at Main Entrance.",
    ],
  },
};

const FOLLOW_UP: Partial<Record<TypeKey, string[]>> = {
  fall: ["Check bedside call-light reachability.", "Review staffing around the time of the event."],
  violence: ["Review ER Waiting capacity and queue length.", "Debrief staff on de-escalation."],
  restricted: ["Verify access list.", "Remind staff not to hold doors."],
  infant: ["Review Code Pink drill timing.", "Confirm exit door alarm response."],
  fire: ["Facilities inspection.", "Confirm suppression system status."],
};

/* ---------------- report builders ---------------- */
function buildShift(key: ShiftKey, pool: Inc[]): Report {
  if (key !== "live") {
    const c = CANNED[key];
    return {
      title: `Shift summary · ${c.t}`,
      secs: [
        { h: "Overview", p: `HospitalSense raised ${c.n} incidents: ${c.c} critical and ${c.f} false alarms. Busiest zone: ${c.top}. All incidents were closed before handover.` },
        { h: "Notable incidents", ul: c.items },
        { h: "Recommendations", ul: [`Keep an extra officer near ${c.top} during peak hours.`, "Review camera angles that triggered the false alarms."] },
      ],
    };
  }

  const now = new Date();
  const from = new Date(now.getTime() - 3 * 3600 * 1000);
  const L = pool.filter((i) => i.minsAgo <= 180);
  const A = L.filter(isActive).sort(byPri);
  const critical = L.filter((i) => i.severity === "critical");
  const falseAlarms = L.filter((i) => i.status === "False alarm");
  const title = `Shift summary · last 3 hours (${hm(from)}–${hm(now)})`;

  if (L.length === 0) {
    return { title, secs: [{ h: "Overview", p: "No incidents were raised in the last three hours." }] };
  }

  const byZone: Record<string, number> = {};
  const byType: Record<string, number> = {};
  L.forEach((i) => {
    byZone[i.zone] = (byZone[i.zone] ?? 0) + 1;
    byType[label(i)] = (byType[label(i)] ?? 0) + 1;
  });
  const mx = Math.max(...Object.values(byZone));
  const tops = Object.keys(byZone).filter((z) => byZone[z] === mx);

  const falls = L.filter((i) => typeOf(i) === "fall");
  const confirmedFalls = falls.filter((i) => i.status !== "False alarm");
  const bedExits = L.filter((i) => typeOf(i) === "bedexit");
  const violence = L.filter((i) => typeOf(i) === "violence");
  const earlyViolence = violence.filter((i) => levelOf(i) <= 1);
  const lowConf = falseAlarms.filter((i) => i.confidence < 75);

  const recs = [`Add a roaming officer near ${tops.join(" and ")} while alerts there stay high.`];
  if (confirmedFalls.length) recs.push(`Review bedside layout and call-light reach where falls occurred (${[...new Set(confirmedFalls.map((i) => i.zone))].join(", ")}).`);
  if (falseAlarms.length) recs.push(`Review rule sensitivity for the ${plural(falseAlarms.length, "false alarm")}, especially in ${[...new Set(falseAlarms.map((i) => i.zone))].join(", ")}.`);

  return {
    title,
    secs: [
      {
        h: "Overview",
        p: `HospitalSense raised ${plural(L.length, "incident")} in the last three hours: ${critical.length} critical, ${A.length} still open and ${falseAlarms.length} false alarms (${Math.round((falseAlarms.length / L.length) * 100)}%). The busiest ${tops.length > 1 ? "zones were" : "zone was"} ${tops.join(", ")} with ${plural(mx, "alert")}${tops.length > 1 ? " each" : ""}.`,
      },
      { h: "By type", ul: Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t}: ${n}`) },
      {
        h: "Open now",
        ul: A.length
          ? A.map((i) => `${i.id} · ${label(i)} · ${i.zone}, ${i.floorName} · ${i.status} (${age(i.minsAgo * 60)} open)`)
          : ["No open incidents."],
      },
      {
        h: "Patterns",
        ul: [
          `Falls: ${confirmedFalls.length} confirmed${bedExits.length ? `, plus ${plural(bedExits.length, "bed-exit warning")} caught before a fall` : ""}.`,
          `Violence: ${plural(violence.length, "alert")}, ${earlyViolence.length} stopped at the verbal or threatening stage.`,
          falseAlarms.length
            ? `False alarms: ${falseAlarms.length}, of which ${lowConf.length} were below 75% confidence.`
            : "No false alarms in this period.",
        ],
      },
      { h: "Recommendations", ul: recs },
      {
        h: "Handover notes",
        p: A.length
          ? `${A.filter((i) => i.severity === "critical" || i.severity === "high").map((i) => `${i.zone} (${label(i).toLowerCase()})`).join(", ") || "Open incidents"} must be closed or handed over with a named owner.`
          : "Nothing is open. No handover actions needed.",
      },
    ],
  };
}

function buildIncident(i: Inc): Report {
  const t = typeOf(i);
  const notified = notifiedOf(i);
  const reason = i.reason ?? `The AI flagged a ${label(i).toLowerCase()} event in ${i.zone} on ${i.floorName} with ${i.confidence}% confidence.`;
  const timeline = [
    { time: i.time, who: "HospitalSense AI", text: `Event detected on camera ${i.camera}.` },
    { time: i.time, who: "System", text: `Alert created and routed: ${notified.join(", ")}.` },
    ...(i.timeline ?? []),
  ];
  return {
    title: `Incident report · ${i.id}`,
    secs: [
      { h: "Summary", p: `${label(i)} incident at ${i.zone}, ${i.floorName}, detected at ${i.time}. ${i.title}. Severity ${i.severity}. Current status: ${i.status}.` },
      { h: "Detection", p: `${reason} Confidence ${i.confidence}%. Camera ${i.camera}. Detection uses pose and behavior only, with no facial recognition and no patient identifiers.` },
      { h: "Timeline", ul: timeline.map((e) => `${e.time} · ${e.who}: ${e.text}`) },
      { h: "Response", p: `Responder: ${i.responder ?? "Not yet assigned"}. Notifications sent through: ${notified.join(", ")}.` },
      { h: "Outcome", p: isActive(i) ? "Incident is still open. This report is a working draft." : `Closed as "${i.status}".` },
      { h: "Evidence", ul: [`Event clip, 15 s (${i.id}-clip-01), retained 90 days by policy.`, "3 key frames: −5 s, event, +10 s.", "Audit trail of everyone who viewed the clip."] },
      { h: "Contributing factors and follow-up", ul: FOLLOW_UP[t] ?? ["Review rule sensitivity for this zone.", "No further action needed if closed."] },
    ],
  };
}

const reportText = (r: Report) =>
  `${r.title}\nDRAFT - needs human review\n\n` +
  r.secs.map((s) => `${s.h}\n${s.p ?? ""}${s.ul ? s.ul.map((x) => `- ${x}`).join("\n") : ""}`).join("\n\n");

/* ---------------- page ---------------- */
const SELECT = `rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 shadow-sm ${FOCUS}`;

export default function AiReportsPage() {
  const pool = useMemo(() => (INCIDENTS as unknown as Inc[]).filter(visible), []);

  const [kind, setKind] = useState<Kind>("shift");
  const [shift, setShift] = useState<ShiftKey>("live");
  const [incId, setIncId] = useState<string>(() => [...pool].filter(isActive).sort(byPri)[0]?.id ?? pool[0]?.id ?? "");
  const [phase, setPhase] = useState<Phase>("idle");
  const [report, setReport] = useState<Report | null>(null);
  const [shown, setShown] = useState(0);
  const [clock, setClock] = useState("");
  const [genAt, setGenAt] = useState("");
  const [toast, setToast] = useState("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clearTimers, []);
  useEffect(() => {
    const upd = () => setClock(new Date().toLocaleTimeString("en-GB"));
    upd();
    const t = setInterval(upd, 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const reset = () => { clearTimers(); setReport(null); setShown(0); setPhase("idle"); };

  const generate = () => {
    clearTimers();
    setReport(null);
    setShown(0);
    setPhase("busy");
    timers.current.push(
      setTimeout(() => {
        const inc = pool.find((i) => i.id === incId);
        const r = kind === "shift" ? buildShift(shift, pool) : inc ? buildIncident(inc) : null;
        if (!r) { setPhase("idle"); return; }
        setReport(r);
        setGenAt(new Date().toLocaleTimeString("en-GB"));
        setPhase("done");
        r.secs.forEach((_, k) => timers.current.push(setTimeout(() => setShown(k + 1), 420 * (k + 1))));
      }, 900),
    );
  };

  const copy = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(reportText(report));
      setToast("Copied to clipboard.");
    } catch {
      setToast("Copy was blocked. Select the text to copy it.");
    }
  };

  const finished = phase === "done" && report !== null && shown >= report.secs.length;
  const incidentOptions = [...pool].sort((a, b) => a.minsAgo - b.minsAgo);

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">AI Reports</h1>
          <p className="mt-1 text-sm text-slate-500">Drafts written from incident data. A person reviews before anything is filed.</p>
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

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm" role="group" aria-label="Report type">
          {([["shift", "Shift summary"], ["inc", "Incident report"]] as [Kind, string][]).map(([k, l]) => (
            <button key={k} onClick={() => { setKind(k); reset(); }} aria-pressed={kind === k}
              className={`whitespace-nowrap rounded-md px-3.5 py-1.5 text-[13px] font-medium transition-colors ${FOCUS} ${kind === k ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"}`}>{l}</button>
          ))}
        </div>

        {kind === "shift" ? (
          <select value={shift} onChange={(e) => { setShift(e.target.value as ShiftKey); reset(); }} aria-label="Shift" className={SELECT}>
            <option value="live">Current shift, last 3 hours</option>
            <option value="night">Night shift, 23:00–07:00</option>
            <option value="eve">Yesterday, evening shift</option>
          </select>
        ) : (
          <select value={incId} onChange={(e) => { setIncId(e.target.value); reset(); }} aria-label="Incident" className={`${SELECT} max-w-[22rem]`}>
            {incidentOptions.map((i) => <option key={i.id} value={i.id}>{i.id} · {label(i)} · {i.zone}</option>)}
          </select>
        )}

        <Btn kind="pri" onClick={generate}>{report || phase === "busy" ? "Regenerate" : "Generate with AI"}</Btn>
        {finished && <Btn onClick={copy}>Copy text</Btn>}
      </div>

      {/* Report */}
      <div className={`${CARD} max-w-3xl p-6`} aria-live="polite">
        {phase === "idle" && <p className="py-8 text-center text-sm text-slate-500">Choose a report and select Generate.</p>}

        {phase === "busy" && (
          <div className="flex items-center justify-center gap-2.5 py-8 text-sm text-slate-500">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600 motion-reduce:animate-none" aria-hidden />
            Reading incidents and writing the draft…
          </div>
        )}

        {phase === "done" && report && (
          <article>
            <p className="font-mono text-xs text-slate-500">Generated {genAt} by HospitalSense AI</p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-slate-900">{report.title}</h2>
            <div className="mt-3 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Draft. Needs review by a security manager before filing.
            </div>

            {report.secs.slice(0, shown).map((s) => (
              <section key={s.h} className="mt-5">
                <h3 className="text-sm font-semibold text-slate-900">{s.h}</h3>
                {s.p && <p className="mt-1.5 max-w-[70ch] text-sm leading-relaxed text-slate-600">{s.p}</p>}
                {s.ul && (
                  <ul className="mt-1.5 max-w-[70ch] list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-600 marker:text-slate-400">
                    {s.ul.map((x, k) => <li key={k}>{x}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </article>
        )}
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}