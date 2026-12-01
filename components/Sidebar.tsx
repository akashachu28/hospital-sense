"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { INCIDENTS } from "@/lib/data";
import { ROLES, ROUTES, useRole, type NavKey } from "@/lib/roles";

const Icon = ({ children }: { children: ReactNode }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-[18px] w-[18px] shrink-0"
    aria-hidden
  >
    {children}
  </svg>
);

const ICONS: Record<NavKey, ReactNode> = {
  command: (
    <Icon>
      <rect x="2" y="2" width="7" height="7" rx="1" />
      <rect x="11" y="2" width="7" height="7" rx="1" />
      <rect x="2" y="11" width="7" height="7" rx="1" />
      <rect x="11" y="11" width="7" height="7" rx="1" />
    </Icon>
  ),
  incidents: (
    <Icon>
      <path d="M10 3l7 13H3z" />
      <path d="M10 8v4M10 14.5v.5" />
    </Icon>
  ),
  map: (
    <Icon>
      <path d="M2 5l6-2 4 2 6-2v12l-6 2-4-2-6 2V5z" />
      <path d="M8 3v12M12 5v12" />
    </Icon>
  ),
  ops: (
    <Icon>
      <path d="M2 16l4-6 4 3 4-8 4 4" />
    </Icon>
  ),
  analytics: (
    <Icon>
      <path d="M4 16V9M10 16V4M16 16v-5" />
    </Icon>
  ),
  reports: (
    <Icon>
      <path d="M5 2h7l4 4v12H5z" />
      <path d="M12 2v4h4M8 10h5M8 13h5" />
    </Icon>
  ),
  rules: (
    <Icon>
      <path d="M4 5h1.5M8.5 5H16M4 10h7.5M14.5 10H16M4 15h2.5M9.5 15H16" />
      <circle cx="7" cy="5" r="1.5" />
      <circle cx="13" cy="10" r="1.5" />
      <circle cx="8" cy="15" r="1.5" />
    </Icon>
  ),
  compliance: (
    <Icon>
      <path d="M10 2l6 2v5c0 4-3 7-6 9-3-2-6-5-6-9V4z" />
      <path d="M7.5 10l2 2 3-4" />
    </Icon>
  ),
  health: (
    <Icon>
      <path d="M2 10h3l2-6 3 12 2-8 2 4h4" />
    </Icon>
  ),
};

export default function Sidebar() {
  const pathname = usePathname();
  const { role } = useRole();
  const R = ROLES[role];

  const activeCount = INCIDENTS.filter(
    (i) => i.status === "New" || i.status === "Acknowledged" || i.status === "Dispatched"
  ).length;

  // Flat list, in the order defined for the role in lib/roles.tsx
  const items = R.nav.map((key) => ({
    key,
    href: ROUTES[key].href,
    // nurses see the command page as "Unit Alerts"
    label: key === "command" && role === "nurse" ? "Unit Alerts" : ROUTES[key].label,
    badge: key === "command" || key === "incidents",
  }));

  return (
    <aside className="flex h-full w-60 shrink-0 flex-col overflow-y-auto border-r border-gray-200 bg-white">
      <nav className="flex flex-1 flex-col gap-0.5 px-3 py-4" aria-label="Main">
        {items.map((item) => {
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={[
                "group relative flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600",
                isActive
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
              ].join(" ")}
            >
              {isActive && (
                <span
                  className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-blue-600"
                  aria-hidden
                />
              )}
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={
                    isActive
                      ? "text-blue-600"
                      : "text-gray-400 transition-colors group-hover:text-gray-600"
                  }
                >
                  {ICONS[item.key]}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && activeCount > 0 && (
                <span className="shrink-0 rounded-full bg-red-500 px-1.5 py-0.5 font-mono text-[11px] font-semibold leading-none text-white">
                  {activeCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="space-y-3 border-t border-gray-200 p-3">
        <div className="flex items-center gap-2.5 rounded-lg bg-gray-50 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-100 text-xs font-semibold text-blue-700">
            {R.initials}
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium text-gray-900">{R.user}</p>
            <p className="truncate text-xs text-gray-500">{R.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-1 text-xs text-gray-400">
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-3.5 w-3.5 shrink-0"
            aria-hidden
          >
            <path d="M8 2C5.8 2 4 3.8 4 6c0 3 4 8 4 8s4-5 4-8c0-2.2-1.8-4-4-4z" />
            <circle cx="8" cy="6" r="1.5" />
          </svg>
          <span className="truncate">{"St. Mary's General Hospital"}</span>
        </div>
      </div>
    </aside>
  );
}