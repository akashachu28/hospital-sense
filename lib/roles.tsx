"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type RoleKey = "operator" | "nurse" | "manager" | "admin";
export type NavKey =
  | "command" | "incidents" | "map" | "ops" | "analytics"
  | "reports" | "rules" | "compliance" | "health";

export const ROUTES: Record<NavKey, { href: string; label: string }> = {
  command:    { href: "/",              label: "Command Center" },
  incidents:  { href: "/incidents",     label: "Incidents" },
  map:        { href: "/map",           label: "Floor Map" },
  ops:        { href: "/operations",    label: "Operations" },
  analytics:  { href: "/analytics",     label: "Analytics" },
  reports:    { href: "/ai-reports",    label: "AI Reports" },
  rules:      { href: "/rules",         label: "Detection Rules" },
  compliance: { href: "/privacy-audit", label: "Privacy & Audit" },
  health:     { href: "/health",        label: "System Health" },
};

export const ROLES: Record<
  RoleKey,
  { name: string; user: string; initials: string; nav: NavKey[]; home: string }
> = {
  operator: {
    name: "Security Operator", user: "M. Rivera", initials: "MR",
    nav: ["command", "incidents", "map", "ops", "health"], home: "/",
  },
  nurse: {
    name: "Charge Nurse", user: "D. Patel", initials: "DP",
    nav: ["command", "map", "reports"], home: "/",
  },
  manager: {
    name: "Security Manager", user: "J. Okafor", initials: "JO",
    nav: ["command", "incidents", "map", "ops", "analytics", "reports", "health"], home: "/",
  },
  admin: {
    name: "Risk & Compliance", user: "S. Whitfield", initials: "SW",
    nav: ["analytics", "incidents", "ops", "reports", "rules", "compliance", "health"],
    home: "/analytics",
  },
};

type Ctx = { role: RoleKey; setRole: (r: RoleKey) => void };
const RoleContext = createContext<Ctx | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<RoleKey>(() => {
    try {
      const saved = localStorage.getItem("hs-role") as RoleKey | null;
      if (saved && saved in ROLES) return saved;
    } catch {}
    return "operator";
  });

  const setRole = (r: RoleKey) => {
    setRoleState(r);
    try { localStorage.setItem("hs-role", r); } catch {}
  };

  return <RoleContext.Provider value={{ role, setRole }}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole must be used inside <RoleProvider>");
  return ctx;
}