"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { INCIDENTS } from "@/lib/data";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Command Center",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <rect x="2" y="2" width="7" height="7" rx="1" />
        <rect x="11" y="2" width="7" height="7" rx="1" />
        <rect x="2" y="11" width="7" height="7" rx="1" />
        <rect x="11" y="11" width="7" height="7" rx="1" />
      </svg>
    ),
  },
  {
    href: "/incidents",
    label: "Incidents",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <path d="M10 3l7 13H3z" />
        <path d="M10 8v4M10 14.5v.5" />
      </svg>
    ),
    badge: true,
  },
  {
    href: "/map",
    label: "Floor Map",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <path d="M2 5l6-2 4 2 6-2v12l-6 2-4-2-6 2V5z" />
        <path d="M8 3v12M12 5v12" />
      </svg>
    ),
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <path d="M2 16l4-6 4 3 4-8 4 4" />
      </svg>
    ),
  },
  {
    href: "/rules",
    label: "Detection Rules",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <circle cx="10" cy="10" r="3" />
        <path d="M10 2v2M10 16v2M2 10h2M16 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" />
      </svg>
    ),
  },
  {
    href: "/health",
    label: "System Health",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0" aria-hidden>
        <path d="M2 10h3l2-6 3 12 2-8 2 4h4" />
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const activeCount = INCIDENTS.filter(
    (i) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched"
  ).length;

  return (
    <aside className="w-52 shrink-0 border-r border-gray-200 bg-white flex flex-col h-full overflow-y-auto">
      <nav className="flex-1 p-2 flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={[
                "flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                isActive
                  ? "bg-blue-50 text-blue-700 border-l-2 border-blue-600 pl-2.5"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
              ].join(" ")}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="flex items-center gap-2 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && activeCount > 0 && (
                <span className="shrink-0 text-[11px] font-semibold bg-red-500 text-white rounded-full px-1.5 py-0.5 leading-none font-mono">
                  {activeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-200 text-xs text-gray-500">
        <p className="font-medium text-gray-700">M. Rivera</p>
        <p>Security Operator</p>
        <p className="mt-1 text-gray-400">St. Mary's General Hospital</p>
      </div>
    </aside>
  );
}
