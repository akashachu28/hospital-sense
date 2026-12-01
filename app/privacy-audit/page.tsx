"use client";

import { useEffect, useState } from "react";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { H2, Btn, FOCUS, CARD } from "@/components/CommandCenter";

/* Who is viewing this page. Only Risk & Compliance (admin) can change privacy settings.
   Kept as a constant (not a prop) so this file stays a valid Next.js page. */
type Role = "operator" | "nurse" | "manager" | "admin";
const ROLE: Role = "admin";

const WHO: Record<Role, { user: string; role: string }> = {
  operator: { user: "M. Rivera", role: "Security Operator" },
  nurse: { user: "D. Patel", role: "Charge Nurse" },
  manager: { user: "J. Okafor", role: "Security Manager" },
  admin: { user: "S. Whitfield", role: "Risk & Compliance" },
};

/* ------------------------------------------------------------------ */
/* Demo data (same as the HTML prototype)                              */
/* ------------------------------------------------------------------ */
type AuditEntry = { ago?: number; ts?: number; user: string; role: string; act: string; obj: string };

/** `ago` = minutes before the page loaded. Entries you add while using the page carry a real `ts`. */
const SEED: AuditEntry[] = [
  { ago: 62, user: "S. Whitfield", role: "Risk & Compliance", act: "Viewed incident report", obj: "INC-2034" },
  { ago: 48, user: "M. Rivera", role: "Security Operator", act: "Exported evidence package", obj: "INC-2036" },
  { ago: 33, user: "J. Okafor", role: "Security Manager", act: "Changed rule sensitivity", obj: "Restricted-area access" },
  { ago: 27, user: "D. Patel", role: "Charge Nurse", act: "Viewed incident clip", obj: "INC-2038" },
  { ago: 15, user: "M. Rivera", role: "Security Operator", act: "Viewed incident clip", obj: "INC-2041" },
  { ago: 9, user: "S. Whitfield", role: "Risk & Compliance", act: "Opened audit log", obj: "All users" },
  { ago: 4, user: "M. Rivera", role: "Security Operator", act: "Viewed incident clip", obj: "INC-2042" },
];

const MATRIX: [string, string, string, string, string][] = [
  ["View live alerts", "Y", "Y", "Y", "Y"],
  ["Watch incident clips", "Y", "Unit only", "Y", "Audit only"],
  ["Dispatch and resolve", "Y", "Acknowledge", "Y", "N"],
  ["Change detection rules", "N", "N", "Request", "Y"],
  ["Export evidence", "Y", "N", "Y", "Y"],
  ["View audit log", "N", "N", "Y", "Y"],
];

const POLICY: [string, string, string?][] = [
  ["Facial recognition", "Not used", "text-emerald-600"],
  ["Analysis type", "Pose and behavior only"],
  ["Continuous video storage", "None, incident clips only"],
  ["Incident clip retention", "90 days (configurable)", "font-mono text-xs"],
  ["Audit log retention", "6 years", "font-mono text-xs"],
  ["Reports", "No patient identifiers"],
];

const fmt = (ms: number) => new Date(ms).toLocaleTimeString("en-GB");
const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */
const Panel = ({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) => (
  <div className={`${CARD} p-4 ${className}`}>{title && <div className="mb-3"><H2>{title}</H2></div>}{children}</div>
);

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative h-[22px] w-[38px] flex-none rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} ${on ? "bg-teal-600" : "bg-slate-300"}`}
    >
      <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[19px]" : "left-[3px]"}`} />
    </button>
  );
}

const cellTone = (v: string) => (v === "Y" ? "text-emerald-600" : v === "N" ? "text-slate-400" : "text-amber-600");
const cellText = (v: string) => (v === "Y" ? "Yes" : v === "N" ? "No" : v);

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */
export default function PrivacyAuditPage() {
  const editable = ROLE === "admin";

  const [privacy, setPrivacy] = useState(true);
  const [entries, setEntries] = useState<AuditEntry[]>(SEED);
  const [base, setBase] = useState(0);
  const [toast, setToast] = useState("");

  useEffect(() => {
    setBase(Date.now());
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const tsOf = (e: AuditEntry): number => e.ts ?? (base > 0 ? base - (e.ago ?? 0) * 60000 : 0);

  const log = (act: string, obj: string) =>
    setEntries((p) => [...p, { ts: Date.now(), user: WHO[ROLE].user, role: WHO[ROLE].role, act, obj }]);

  const togglePrivacy = () => {
    const next = !privacy;
    setPrivacy(next);
    log("Changed privacy mode", next ? "On" : "Off");
  };

  const rows = [...entries]
    .map((e) => ({ e, ts: tsOf(e) }))
    .sort((a, b) => b.ts - a.ts);

  const exportCsv = () => {
    const header = ["Time", "User", "Role", "Action", "Object"];
    const lines = rows.map(({ e, ts }) => [ts > 0 ? new Date(ts).toISOString() : "", e.user, e.role, e.act, e.obj].map(csvCell).join(","));
    const blob = new Blob([[header.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-log.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setToast(`Audit log exported as CSV (${rows.length} entries).`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Privacy &amp; Audit</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Privacy-by-design controls for a US (HIPAA) hospital deployment. Retention periods are configurable per hospital policy.
          </p>
        </div>
        
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-2">
        {/* Privacy controls */}
        <Panel title="Privacy controls">
          <div className="flex items-start justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-medium text-slate-900">Blur scene backgrounds in clips</p>
              <p className="mt-0.5 text-xs text-slate-500">People appear as anonymous skeletons. Rooms, screens and documents stay blurred.</p>
              {!editable && <p className="mt-1 text-xs text-slate-400">Only Risk &amp; Compliance can change this.</p>}
            </div>
            <div className="flex flex-none items-center gap-2 pt-0.5">
              <span className="text-xs font-medium text-slate-500">{privacy ? "On" : "Off"}</span>
              <Switch on={privacy} onChange={togglePrivacy} label="Privacy mode" disabled={!editable} />
            </div>
          </div>
          <table className="w-full border-collapse text-sm">
            <tbody className="[&>tr]:border-t [&>tr]:border-slate-100">
              {POLICY.map(([k, v, cls]) => (
                <tr key={k}>
                  <td className="py-2.5 pr-4 text-slate-600">{k}</td>
                  <td className={`py-2.5 text-right font-medium text-slate-800 ${cls ?? ""}`}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        {/* Permission matrix */}
        <Panel title="Who can do what">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] border-collapse text-sm">
              <thead className="text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
                <tr>
                  <th scope="col" className="px-2 py-2" />
                  {["Operator", "Nurse", "Manager", "Compliance"].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="[&>tr]:border-b [&>tr]:border-slate-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-slate-50">
                {MATRIX.map(([action, ...cells]) => (
                  <tr key={action}>
                    <td className="px-2 py-2.5 text-slate-800">{action}</td>
                    {cells.map((v, k) => (
                      <td key={k} className={`px-2 py-2.5 font-medium ${cellTone(v)}`}>{cellText(v)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      {/* Audit log */}
      <div className={`${CARD} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <div className="flex items-center gap-2">
            <H2>Audit log</H2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">{rows.length}</span>
          </div>
          <Btn sm onClick={exportCsv}>Export CSV</Btn>
        </div>
        <div className="overflow-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
              <tr>
                {["Time", "User", "Role", "Action", "Object"].map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="[&>tr]:border-b [&>tr]:border-slate-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-slate-50">
              {rows.map(({ e, ts }, k) => (
                <tr key={k}>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-600" suppressHydrationWarning>{ts > 0 ? fmt(ts) : "--:--:--"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-800">{e.user}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-500">{e.role}</td>
                  <td className="px-4 py-2.5 text-slate-700">{e.act}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-slate-600">{e.obj}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}