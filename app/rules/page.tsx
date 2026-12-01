"use client";

import { useState } from "react";
import { RULES, TYPE_LABEL, type DetectionRule } from "@/lib/data";

const TYPE_ICONS: Record<string, string> = {
  fall: "🤕", violence: "⚡", restricted: "🔒", infant: "👶",
  fire: "🔥", wandering: "🚶", bedexit: "🛏", crowd: "👥",
  duress: "🆘", tamper: "📷", object: "📦",
};

export default function RulesPage() {
  const [rules, setRules] = useState<DetectionRule[]>(RULES);
  const [editing, setEditing] = useState<string | null>(null);

  function toggleRule(id: string) {
    setRules((prev) => prev.map((r) => r.id === id ? { ...r, enabled: !r.enabled } : r));
  }

  function setSensitivity(id: string, val: number) {
    setRules((prev) => prev.map((r) => r.id === id ? { ...r, sensitivityPct: val } : r));
  }

  const enabledCount = rules.filter((r) => r.enabled).length;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Detection Rules</h1>
          <p className="text-sm text-gray-500 mt-0.5">{enabledCount} of {rules.length} rules enabled</p>
        </div>
        <button className="text-xs font-medium bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors">
          + Add rule
        </button>
      </div>

      <div className="space-y-3">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className={`bg-white border rounded-xl transition-colors ${
              rule.enabled ? "border-gray-200" : "border-gray-100 opacity-60"
            }`}
          >
            <div
              className="flex items-start gap-4 p-4 cursor-pointer"
              onClick={() => setEditing(editing === rule.id ? null : rule.id)}
            >
              {/* Type icon */}
              <span className="text-xl mt-0.5 select-none" aria-hidden>{TYPE_ICONS[rule.type] ?? "🔔"}</span>

              {/* Name + meta */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-gray-900">{rule.name}</span>
                  <span className="text-[11px] text-gray-500 border border-gray-200 rounded px-1.5 py-0.5">{TYPE_LABEL[rule.type]}</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Zones: {rule.zones} · Schedule: {rule.schedule} · Escalation: {rule.escalationMins === 0 ? "immediate" : `${rule.escalationMins} min`}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {rule.channels.map((ch) => (
                    <span key={ch} className="text-[11px] bg-gray-100 text-gray-600 rounded px-1.5 py-0.5">{ch}</span>
                  ))}
                </div>
              </div>

              {/* Sensitivity + toggle */}
              <div className="shrink-0 flex flex-col items-end gap-2">
                {/* Toggle */}
                <button
                  onClick={(e) => { e.stopPropagation(); toggleRule(rule.id); }}
                  role="switch"
                  aria-checked={rule.enabled}
                  className={`relative w-9 h-5 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    rule.enabled ? "bg-blue-600" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                      rule.enabled ? "translate-x-4" : "translate-x-0.5"
                    }`}
                  />
                </button>
                <span className={`text-xs font-medium ${rule.enabled ? "text-green-600" : "text-gray-400"}`}>
                  {rule.enabled ? "On" : "Off"}
                </span>
              </div>
            </div>

            {/* Expanded editor */}
            {editing === rule.id && (
              <div className="border-t border-gray-100 px-4 py-3 bg-gray-50 rounded-b-xl space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <label className="text-gray-500 font-medium">Sensitivity threshold</label>
                    <span className="font-mono font-semibold text-gray-700">{rule.sensitivityPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={99}
                    value={rule.sensitivityPct}
                    onChange={(e) => setSensitivity(rule.id, Number(e.target.value))}
                    className="w-full accent-blue-600"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-0.5">
                    <span>Fewer alerts (strict)</span>
                    <span>More alerts (sensitive)</span>
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setEditing(null)}
                    className="text-xs font-medium border border-gray-200 text-gray-600 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => setEditing(null)}
                    className="text-xs font-medium bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Save changes
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
