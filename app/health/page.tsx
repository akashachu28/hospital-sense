import { CAMERAS } from "@/lib/data";

const NODES = [
  { id: "EDGE-01", floor: "Ground",  cams: 8, cpu: 42, mem: 61, uptime: "14 d 7 h" },
  { id: "EDGE-02", floor: "Level 1", cams: 8, cpu: 38, mem: 55, uptime: "14 d 7 h" },
  { id: "EDGE-03", floor: "Level 2", cams: 8, cpu: 51, mem: 67, uptime: "9 d 2 h"  },
  { id: "EDGE-04", floor: "Level 3", cams: 8, cpu: 29, mem: 48, uptime: "14 d 7 h" },
];

function MeterBar({ pct, warn = 70, crit = 85 }: { pct: number; warn?: number; crit?: number }) {
  const color = pct >= crit ? "bg-red-500" : pct >= warn ? "bg-yellow-400" : "bg-green-500";
  return (
    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden w-full">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function HealthPage() {
  const online = CAMERAS.filter((c) => c.status === "online").length;
  const degraded = CAMERAS.filter((c) => c.status === "degraded").length;
  const offline = CAMERAS.filter((c) => c.status === "offline").length;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 tracking-tight">System Health</h1>
        <p className="text-sm text-gray-500 mt-0.5">Infrastructure and camera status</p>
      </div>

      {/* Top-level status banner */}
      <div className={`flex items-center gap-3 p-3 rounded-xl border text-sm font-medium ${
        offline > 0 || degraded > 0
          ? "bg-yellow-50 border-yellow-200 text-yellow-800"
          : "bg-green-50 border-green-200 text-green-800"
      }`}>
        <span className={`w-2.5 h-2.5 rounded-full ${offline > 0 ? "bg-red-500" : degraded > 0 ? "bg-yellow-400" : "bg-green-500"}`} />
        {offline > 0 || degraded > 0
          ? `${offline} offline, ${degraded} degraded — attention required`
          : "All systems operational"}
      </div>

      {/* Camera summary tiles */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-green-200 rounded-xl p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Online</p>
          <p className="text-3xl font-semibold font-mono text-green-600 mt-1">{online}</p>
          <p className="text-xs text-gray-400 mt-1">{Math.round((online / CAMERAS.length) * 100)}% of fleet</p>
        </div>
        <div className="bg-white border border-yellow-200 rounded-xl p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Degraded</p>
          <p className="text-3xl font-semibold font-mono text-yellow-600 mt-1">{degraded}</p>
          <p className="text-xs text-gray-400 mt-1">reduced frame rate</p>
        </div>
        <div className="bg-white border border-red-200 rounded-xl p-4">
          <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">Offline</p>
          <p className="text-3xl font-semibold font-mono text-red-600 mt-1">{offline}</p>
          <p className="text-xs text-gray-400 mt-1">no signal</p>
        </div>
      </div>

      {/* Edge nodes */}
      <div>
        <h2 className="text-sm font-semibold text-gray-800 mb-3">Edge Nodes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {NODES.map((node) => (
            <div key={node.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900 font-mono">{node.id}</p>
                  <p className="text-xs text-gray-500">{node.floor} · {node.cams} cameras</p>
                </div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-green-600">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  Running
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-500">CPU</span>
                    <span className="font-mono font-medium text-gray-700">{node.cpu}%</span>
                  </div>
                  <MeterBar pct={node.cpu} />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-gray-500">Memory</span>
                    <span className="font-mono font-medium text-gray-700">{node.mem}%</span>
                  </div>
                  <MeterBar pct={node.mem} />
                </div>
                <div className="flex justify-between pt-1 border-t border-gray-100">
                  <span className="text-gray-500">Uptime</span>
                  <span className="font-mono font-medium text-gray-700">{node.uptime}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full camera table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-800">All Cameras ({CAMERAS.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-gray-100">
                {["Camera ID", "Floor", "Zone", "Status", "FPS", "Latency", "Node"].map((h) => (
                  <th key={h} className="text-left text-gray-500 font-medium uppercase tracking-wide px-4 py-2.5 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {CAMERAS.map((cam) => (
                <tr key={cam.id} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 font-mono font-medium text-gray-800">{cam.id}</td>
                  <td className="px-4 py-2.5 text-gray-600">{cam.floorName}</td>
                  <td className="px-4 py-2.5 text-gray-600 max-w-40 truncate">{cam.zone}</td>
                  <td className="px-4 py-2.5">
                    <span className={`inline-flex items-center gap-1.5 font-medium ${
                      cam.status === "online" ? "text-green-600" : cam.status === "degraded" ? "text-yellow-600" : "text-red-500"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        cam.status === "online" ? "bg-green-500" : cam.status === "degraded" ? "bg-yellow-400" : "bg-red-500"
                      }`} />
                      {cam.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-gray-700">{cam.fps > 0 ? `${cam.fps} fps` : "—"}</td>
                  <td className="px-4 py-2.5 font-mono text-gray-700">{cam.status !== "offline" ? `${cam.latencyMs} ms` : "—"}</td>
                  <td className="px-4 py-2.5 font-mono text-gray-500">{cam.node}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
