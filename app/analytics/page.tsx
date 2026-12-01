import { INCIDENTS, TYPE_LABEL, type IncidentType } from "@/lib/data";

function countBy(arr: unknown[], key: string): Record<string, number> {
  return arr.reduce<Record<string, number>>((acc, item) => {
    const val = String((item as Record<string, unknown>)[key]);
    acc[val] = (acc[val] ?? 0) + 1;
    return acc;
  }, {});
}

export default function AnalyticsPage() {
  const byType = countBy(INCIDENTS, "type");
  const bySeverity = countBy(INCIDENTS, "severity");
  const byStatus = countBy(INCIDENTS, "status");
  const byFloor = countBy(INCIDENTS, "floorName");

  const totalInc = INCIDENTS.length;
  const resolvedCount = INCIDENTS.filter((i) => i.status === "Resolved" || i.status === "False alarm").length;
  const falseAlarms = INCIDENTS.filter((i) => i.status === "False alarm").length;
  const avgConfidence = Math.round(INCIDENTS.reduce((s, i) => s + i.confidence, 0) / INCIDENTS.length);

  const typeEntries = (Object.entries(byType) as [IncidentType, number][])
    .sort((a, b) => b[1] - a[1]);

  const sevColors: Record<string, string> = {
    critical: "bg-red-500",
    high: "bg-orange-400",
    medium: "bg-yellow-400",
    low: "bg-blue-400",
  };
  const statusColors: Record<string, string> = {
    New: "bg-red-500",
    Acknowledged: "bg-yellow-400",
    Dispatched: "bg-blue-500",
    Resolved: "bg-green-500",
    "False alarm": "bg-gray-300",
  };
  const floorColors = ["bg-purple-400", "bg-blue-400", "bg-teal-400", "bg-indigo-400"];

  // Hourly distribution (minsAgo buckets → hours back)
  const hourBuckets: number[] = new Array(8).fill(0);
  INCIDENTS.forEach((inc) => {
    const h = Math.min(7, Math.floor(inc.minsAgo / 60));
    hourBuckets[h]++;
  });
  const maxHour = Math.max(...hourBuckets);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 tracking-tight">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Incident trends for the current shift</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total incidents", value: totalInc, sub: "this shift" },
          { label: "Resolved", value: resolvedCount, sub: `${Math.round((resolvedCount / totalInc) * 100)}% resolution rate` },
          { label: "False alarms", value: falseAlarms, sub: `${Math.round((falseAlarms / totalInc) * 100)}% of total` },
          { label: "Avg confidence", value: `${avgConfidence}%`, sub: "AI detection accuracy" },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{kpi.label}</p>
            <p className="text-3xl font-semibold font-mono tabular-nums mt-1 text-gray-900">{kpi.value}</p>
            <p className="text-xs text-gray-400 mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* By type bar chart */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Incidents by type</h2>
          <div className="space-y-2.5">
            {typeEntries.map(([type, count]) => (
              <div key={type}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600">{TYPE_LABEL[type]}</span>
                  <span className="font-mono font-medium text-gray-700">{count}</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${(count / totalInc) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* By severity donut-style */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Severity distribution</h2>
          <div className="space-y-2.5">
            {(["critical", "high", "medium", "low"] as const).map((sev) => {
              const count = bySeverity[sev] ?? 0;
              return (
                <div key={sev}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600 capitalize">{sev}</span>
                    <span className="font-mono font-medium text-gray-700">{count} ({Math.round((count / totalInc) * 100)}%)</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${sevColors[sev]}`} style={{ width: `${(count / totalInc) * 100}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hourly distribution */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Incidents by hour (last 8 h)</h2>
          <div className="flex items-end gap-2 h-28">
            {hourBuckets.map((n, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] font-mono text-gray-500">{n > 0 ? n : ""}</span>
                <div
                  className="w-full rounded-t bg-blue-400"
                  style={{ height: maxHour ? `${(n / maxHour) * 80}px` : "2px", minHeight: "2px" }}
                />
                <span className="text-[10px] text-gray-400 font-mono">-{(i + 1) * 1}h</span>
              </div>
            ))}
          </div>
        </div>

        {/* By floor */}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <h2 className="text-sm font-semibold text-gray-800 mb-4">Incidents by floor</h2>
          <div className="space-y-2.5">
            {Object.entries(byFloor)
              .sort((a, b) => Number(a[0].replace("Level ", "").replace("Ground", "0")) - Number(b[0].replace("Level ", "").replace("Ground", "0")))
              .map(([floor, count], i) => (
                <div key={floor}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-600">{floor}</span>
                    <span className="font-mono font-medium text-gray-700">{count}</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${floorColors[i % floorColors.length]}`}
                      style={{ width: `${(count / totalInc) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Status breakdown table */}
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <h2 className="text-sm font-semibold text-gray-800 mb-3">Status summary</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {["Status", "Count", "Share", "Visual"].map((h) => (
                  <th key={h} className="text-left text-xs text-gray-500 font-medium uppercase tracking-wide pb-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {Object.entries(byStatus).sort((a, b) => b[1] - a[1]).map(([status, count]) => (
                <tr key={status}>
                  <td className="py-2 pr-4 font-medium text-gray-700">{status}</td>
                  <td className="py-2 pr-4 font-mono text-gray-700">{count}</td>
                  <td className="py-2 pr-4 text-gray-500">{Math.round((count / totalInc) * 100)}%</td>
                  <td className="py-2 pr-4 w-40">
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${statusColors[status] ?? "bg-gray-300"}`}
                        style={{ width: `${(count / totalInc) * 100}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
