"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Map,
  SlidersHorizontal,
  BarChart3,
  GitCompare,
  Radio,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useRole } from "./RoleContext";
import type { UserRole } from "@/types";

const NAV_ITEMS = [
  { href: "/peta", label: "Peta Wilayah", code: "UC-01", icon: Map },
  { href: "/skenario", label: "Skenario & Simulasi", code: "UC-02/03", icon: SlidersHorizontal },
  { href: "/hasil", label: "Prediksi Dampak", code: "UC-04/05", icon: BarChart3 },
  { href: "/bandingkan", label: "Bandingkan", code: "UC-06", icon: GitCompare },
  { href: "/ingest", label: "Ingest IoT", code: "UC-07", icon: Radio },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, setRole, logout } = useRole();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStandalone =
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/admin/login";

  if (isStandalone) {
    return <>{children}</>;
  }

  const isAdminArea = pathname.startsWith("/admin");

  const handleLogout = async () => {
    const target = isAdminArea || profile.role === "admin" ? "/admin/login" : "/login";
    await logout();
    router.push(target);
  };

  if (isAdminArea) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f4f4f4] text-[#161616]">
        <header className="h-12 bg-[#161616] text-white border-b border-[#262626] sticky top-0 z-40">
          <div className="h-full max-w-[1600px] mx-auto px-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="px-1.5 py-0.5 text-[11px] font-mono-tech font-semibold bg-[#0b6e5b] text-white">
                NDT-ADMIN
              </span>
              <span className="text-[14px] font-semibold tracking-tight">
                Konsol Administrator Sistem
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline font-mono-tech text-[11px] text-[#c6c6c6]">
                {profile.actorName} ({profile.unit})
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] text-[#c6c6c6] hover:text-white hover:bg-[#262626] border border-[#393939] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Admin</span>
              </button>
            </div>
          </div>
        </header>
        <main className="flex-1 w-full max-w-[1600px] mx-auto">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f4f4] text-[#161616]">
      {/* Top 48px Engineering Masthead */}
      <header className="h-12 bg-[#161616] text-white border-b border-[#262626] sticky top-0 z-40">
        <div className="h-full max-w-[1600px] mx-auto px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 h-full">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-mono-tech font-semibold tracking-wider bg-[#0b6e5b] text-white">
                NT
              </span>
              <span className="text-[15px] font-semibold tracking-tight text-white">
                NusaTwin
              </span>
              <span className="hidden xl:inline-block text-[11px] font-mono-tech text-[#8d8d8d] border-l border-[#393939] pl-2.5">
                2045 MVP
              </span>
            </Link>

            <nav className="hidden lg:flex items-center h-full">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`h-full px-3.5 flex items-center gap-2 text-[13px] border-b-2 transition-colors ${
                      active
                        ? "border-[#0b6e5b] text-white bg-[#262626] font-medium"
                        : "border-transparent text-[#c6c6c6] hover:text-white hover:bg-[#202020]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 opacity-80" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-[12px] text-[#e0e0e0]">
              <span className="text-[#c6c6c6]">Peran:</span>
              <select
                aria-label="Pilih peran pengguna"
                value={profile.role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="bg-[#262626] text-white border border-[#393939] px-2.5 py-1 text-[12px] font-medium focus:outline-none focus:border-[#0b6e5b]"
              >
                <option value="planner">Perencana (Bappeda)</option>
                <option value="leader">Pimpinan (Eksekutif)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="Keluar sesi"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] text-[#c6c6c6] hover:text-white hover:bg-[#262626] border border-[#393939] transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-1.5 text-[#c6c6c6] hover:text-white"
              aria-label="Buka menu navigasi"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#161616] border-b border-[#393939] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 text-[13px] ${
                    active
                      ? "bg-[#262626] text-white border-l-2 border-[#0b6e5b]"
                      : "text-[#c6c6c6] hover:bg-[#202020]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  <span className="font-mono-tech text-[11px] text-[#8d8d8d]">
                    {item.code}
                  </span>
                </Link>
              );
            })}
            <div className="pt-2 border-t border-[#262626] flex items-center justify-between text-[12px]">
              <span className="text-[#c6c6c6]">Peran Aktif:</span>
              <select
                value={profile.role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="bg-[#262626] text-white border border-[#393939] px-2 py-1 text-[12px]"
              >
                <option value="planner">Perencana</option>
                <option value="leader">Pimpinan</option>
              </select>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto">{children}</main>

      {/* Subtle Engineering Footer */}
      <footer className="border-t border-[#e0e0e0] bg-white text-[#525252] text-[11px]">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="font-mono-tech text-[#161616] font-medium">
              NUSANTARA DIGITAL TWIN 2045
            </span>
            <span className="text-[#c6c6c6]">|</span>
            <span>
              Aktor aktif: <strong className="text-[#161616]">{profile.actorName}</strong> ({profile.unit})
            </span>
          </div>
          <div className="text-[#6f6f6f]">
            Catatan MVP: Prediksi menggunakan model aturan & regresi dengan data percontohan.
          </div>
        </div>
      </footer>
    </div>
  );
}
