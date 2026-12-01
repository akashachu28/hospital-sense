"use client";

import { useEffect, useState } from "react";
import { RULES, type DetectionRule } from "@/lib/data";
// Shared look-and-feel pieces exported from the Command Center file.
// Adjust the path if CommandCenter.tsx lives somewhere else in your project.
import { Icon, Chip, Btn, TYPES, FOCUS, CARD } from "@/components/CommandCenter";

type Role = "operator" | "nurse" | "manager" | "admin";

/** Every channel a rule can notify. Any extra channel already on a rule is shown too. */
const CHANNELS = ["Console", "Push", "Pager", "SMS", "Nurse-call", "Overhead", "Email"];

type Props = {
  /** Only Risk & Compliance (admin) can edit rules; everyone else gets a read-only view. */
  role?: Role;
};

export default function RulesPage({ role = "admin" }: Props) {
  const editable = role === "admin";

  const [rules, setRules] = useState<DetectionRule[]>(RULES);
  const [clock, setClock] = useState("");
  const [toast, setToast] = useState("");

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

  const toggleRule = (id: string) =>
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)));

  const setSensitivity = (id: string, val: number) =>
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, sensitivityPct: val } : r)));

  const toggleChannel = (id: string, ch: string) =>
    setRules((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, channels: r.channels.includes(ch) ? r.channels.filter((c) => c !== ch) : [...r.channels, ch] }
          : r,
      ),
    );

  const enabledCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="mx-auto max-w-7xl space-y-5 rounded-2xl bg-slate-50 p-4 text-slate-900 ring-1 ring-slate-200 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Detection Rules</h1>
          <p className="mt-1 text-sm text-slate-500">
            {editable
              ? "Tune what the AI looks for, where, and who is told."
              : "View only. Risk & Compliance edits rules."}{" "}
            <span className="text-slate-400">· {enabledCount} of {rules.length} rules enabled</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable && (
            <Btn kind="pri" onClick={() => setToast("Adding new rules isn't available in this demo.")}>+ Add rule</Btn>
          )}
          
        </div>
      </div>

      {/* Rules table */}
      <div className={`${CARD} overflow-auto`}>
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead className="bg-slate-50 text-left text-xs font-medium text-slate-500 shadow-[0_1px_0_#e2e8f0]">
            <tr>
              {["On", "Rule", "Sensitivity", "Zones", "Schedule", "Notify", "Escalate after"].map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr]:border-b [&>tr]:border-slate-100 [&>tr:last-child]:border-0 [&>tr:hover]:bg-slate-50">
            {rules.map((rule) => {
              const icon = TYPES[rule.type as keyof typeof TYPES]?.icon;
              const channels = [...CHANNELS, ...rule.channels.filter((c) => !CHANNELS.includes(c))];
              return (
                <tr key={rule.id} className={rule.enabled ? "" : "opacity-60"}>
                  {/* On / off */}
                  <td className="px-4 py-3 align-middle">
                    <button
                      role="switch"
                      aria-checked={rule.enabled}
                      aria-label={`${rule.name} ${rule.enabled ? "on" : "off"}`}
                      disabled={!editable}
                      onClick={() => toggleRule(rule.id)}
                      className={`relative h-[22px] w-[38px] flex-none rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} ${rule.enabled ? "bg-teal-600" : "bg-slate-300"}`}
                    >
                      <span className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow transition-all ${rule.enabled ? "left-[19px]" : "left-[3px]"}`} />
                    </button>
                  </td>

                  {/* Rule */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      {icon && (
                        <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-slate-200">
                          <Icon d={icon} className="h-4 w-4" />
                        </span>
                      )}
                      <span className="font-medium text-slate-900">{rule.name}</span>
                    </div>
                  </td>

                  {/* Sensitivity */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={rule.sensitivityPct}
                        disabled={!editable}
                        onChange={(e) => setSensitivity(rule.id, Number(e.target.value))}
                        aria-label={`Sensitivity for ${rule.name}`}
                        className="w-32 accent-teal-600 disabled:opacity-50"
                      />
                      <span className="w-8 font-mono text-xs tabular-nums text-slate-700">{rule.sensitivityPct}</span>
                    </div>
                  </td>

                  {/* Zones */}
                  <td className="max-w-[16rem] px-4 py-3 align-middle text-slate-500">{rule.zones}</td>

                  {/* Schedule */}
                  <td className="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-600">{rule.schedule}</td>

                  {/* Notify */}
                  <td className="px-4 py-3 align-middle">
                    <div className="flex max-w-[22rem] flex-wrap gap-1">
                      {channels.map((ch) => {
                        const on = rule.channels.includes(ch);
                        return editable ? (
                          <Chip key={ch} on={on} onClick={() => toggleChannel(rule.id, ch)}>{ch}</Chip>
                        ) : (
                          on && <Chip key={ch} on>{ch}</Chip>
                        );
                      })}
                    </div>
                  </td>

                  {/* Escalate after */}
                  <td className="whitespace-nowrap px-4 py-3 align-middle font-mono text-xs text-slate-600">
                    {rule.escalationMins === 0 ? "Immediate" : `${rule.escalationMins} min`}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-500">
        Higher sensitivity catches more events and raises the false alarm rate. Changes are written to the audit log.
      </p>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-30 max-w-[90vw] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">{toast}</div>
      )}
    </div>
  );
}