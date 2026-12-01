"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ROLES, useRole, type RoleKey } from "@/lib/roles";

const Divider = () => <span className="hidden h-6 w-px bg-gray-200 sm:block" aria-hidden />;

export default function Navbar() {
  const [time, setTime] = useState("");
  const router = useRouter();
  const { role, setRole } = useRole();
  const R = ROLES[role];

  useEffect(() => {
    function tick() {
      setTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  function onRoleChange(next: RoleKey) {
    setRole(next);
    router.push(ROLES[next].home); // land on that role's home page
  }

  return (
    <header className="col-span-2 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      {/* Left: brand */}
      <div className="flex min-w-0 items-center gap-3">
        <Image
          src="/images/mialoLogo.png"
          alt="Mialo"
          width={80}
          height={28}
          className="h-7 w-auto shrink-0"
          priority
        />
        <Divider />
        <span className="hidden truncate text-sm font-medium text-gray-500 sm:block">
          HospitalSense
        </span>
      </div>

      {/* Right: status + role + user */}
      <div className="flex shrink-0 items-center gap-3">
        {/* Live + clock (single pill) */}
        <div
          className="flex h-9 items-center gap-2.5 rounded-full border border-gray-200 bg-gray-50 pl-3 pr-3.5"
          role="status"
          aria-label="Live feed connected"
        >
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
              Live
            </span>
          </span>
          <span className="hidden h-4 w-px bg-gray-200 sm:block" aria-hidden />
          <span
            className="hidden min-w-[4.5rem] font-mono text-sm tabular-nums text-gray-800 sm:block"
            suppressHydrationWarning
          >
            {time || "--:--:--"}
          </span>
        </div>

        <Divider />

        {/* Role selector */}
        <label className="flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white pl-3 pr-1 text-xs text-gray-500 focus-within:ring-2 focus-within:ring-blue-500">
          <span className="hidden font-medium md:block">View as</span>
          <span className="relative">
            <select
              className="h-8 cursor-pointer appearance-none bg-transparent pl-1 pr-6 text-sm font-medium text-gray-800 focus:outline-none"
              value={role}
              onChange={(e) => onRoleChange(e.target.value as RoleKey)}
              aria-label="View as role"
            >
              {(Object.keys(ROLES) as RoleKey[]).map((k) => (
                <option key={k} value={k}>
                  {ROLES[k].name}
                </option>
              ))}
            </select>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-1 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400"
              aria-hidden
            >
              <path d="M5 8l5 5 5-5" />
            </svg>
          </span>
        </label>

        <Divider />

        {/* User */}
        <div className="flex items-center gap-2.5">
          <div className="hidden text-right leading-tight lg:block">
            <p className="text-sm font-medium text-gray-900">{R.user}</p>
            <p className="text-xs text-gray-500">{R.name}</p>
          </div>
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-blue-200 bg-blue-100 text-xs font-semibold text-blue-700"
            title={`${R.user} · ${R.name}`}
          >
            {R.initials}
          </div>
        </div>
      </div>
    </header>
  );
}