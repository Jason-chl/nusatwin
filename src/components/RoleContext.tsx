"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { UserRole } from "@/types";

export interface RoleProfile {
  role: UserRole;
  label: string;
  actorName: string;
  email: string;
  unit: string;
}

const PROFILES: Record<UserRole, RoleProfile> = {
  planner: {
    role: "planner",
    label: "Perencana",
    actorName: "Raka Pratama, S.T.",
    email: "raka.perencana@bappeda.go.id",
    unit: "Bappeda Bidang Tata Ruang",
  },
  leader: {
    role: "leader",
    label: "Pimpinan",
    actorName: "Dr. Indriyani Kusuma",
    email: "indriyani.pimpinan@nusantara2045.go.id",
    unit: "Dewan Kebijakan Pembangunan",
  },
  admin: {
    role: "admin",
    label: "Admin",
    actorName: "Dimas Wijaya",
    email: "dimas.admin@nusantara2045.go.id",
    unit: "Pusdatin & Infrastruktur AI",
  },
};

interface RoleContextValue {
  profile: RoleProfile;
  setRole: (role: UserRole) => void;
  setSessionUser: (user: {
    name: string;
    email: string;
    role: UserRole;
    unit: string;
  }) => void;
  logout: () => Promise<void>;
  canEditScenario: boolean;
  canRunSimulation: boolean;
  canAdmin: boolean;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<RoleProfile>(PROFILES.planner);

  useEffect(() => {
    const cookieMatch = document.cookie
      .split("; ")
      .find((c) => c.startsWith("ndt_session="));
    if (cookieMatch) {
      try {
        const parsed = JSON.parse(decodeURIComponent(cookieMatch.split("=")[1]));
        if (parsed?.role && PROFILES[parsed.role as UserRole]) {
          setProfile({
            role: parsed.role,
            label: PROFILES[parsed.role as UserRole].label,
            actorName: parsed.name ?? PROFILES[parsed.role as UserRole].actorName,
            email: parsed.email ?? PROFILES[parsed.role as UserRole].email,
            unit: parsed.unit ?? PROFILES[parsed.role as UserRole].unit,
          });
          return;
        }
      } catch {
        // ignore invalid cookie
      }
    }

    const saved = window.localStorage.getItem("ndt_active_role") as UserRole | null;
    if (saved && PROFILES[saved]) {
      setProfile(PROFILES[saved]);
    }
  }, []);

  const setRole = (next: UserRole) => {
    setProfile(PROFILES[next]);
    window.localStorage.setItem("ndt_active_role", next);
  };

  const setSessionUser = (user: {
    name: string;
    email: string;
    role: UserRole;
    unit: string;
  }) => {
    setProfile({
      role: user.role,
      label: PROFILES[user.role].label,
      actorName: user.name,
      email: user.email,
      unit: user.unit,
    });
    window.localStorage.setItem("ndt_active_role", user.role);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.localStorage.removeItem("ndt_active_role");
    setProfile(PROFILES.planner);
  };

  return (
    <RoleContext.Provider
      value={{
        profile,
        setRole,
        setSessionUser,
        logout,
        canEditScenario: profile.role === "planner" || profile.role === "admin",
        canRunSimulation: profile.role === "planner" || profile.role === "admin",
        canAdmin: profile.role === "admin",
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used inside RoleProvider");
  }
  return ctx;
}
