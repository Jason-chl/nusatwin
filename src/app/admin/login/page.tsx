"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, AlertCircle, Lock } from "lucide-react";
import { useRole } from "@/components/RoleContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { setSessionUser } = useRole();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, portal: "admin" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Otentikasi admin gagal.");
      } else {
        setSessionUser(data.user);
        router.push("/admin");
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#161616] text-white flex flex-col justify-between p-6 sm:p-10">
      <div className="max-w-[1200px] w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[12px] font-mono-tech text-[#c6c6c6] hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BERANDA</span>
        </Link>
        <div className="font-mono-tech text-[11px] text-[#34d399] flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          <span>ADMIN PORTAL // RESTRICTED</span>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-10 bg-[#202020] border border-[#393939] p-7 sm:p-8 animate-fade-up">
        <div className="flex items-center gap-2 text-[#34d399] font-mono-tech text-[11px] font-semibold mb-2">
          <ShieldCheck className="w-4 h-4" />
          <span>PUSDATIN & INFRASTRUKTUR AI</span>
        </div>
        <h1 className="text-[22px] font-semibold text-white">
          Login Administrator Sistem
        </h1>
        <p className="text-[12px] text-[#c6c6c6] mt-1 mb-6">
          Portal terpisah untuk pengelolaan versi model simulasi, peran RBAC pengguna, ingest data, dan audit log.
        </p>

        {error && (
          <div className="mb-4 p-3 bg-[#3b1214] border-l-4 border-[#da1e28] text-[#ffb3b8] text-[12px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[12px] text-[#c6c6c6] mb-1">
              Email Administrator
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 bg-[#161616] text-white border-b-2 border-[#525252] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
            />
          </div>

          <div>
            <label className="block text-[12px] text-[#c6c6c6] mb-1">
              Kata Sandi Keamanan
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 bg-[#161616] text-white border-b-2 border-[#525252] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-[#0b6e5b] hover:bg-[#085445] disabled:bg-[#525252] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>{loading ? "Memverifikasi..." : "Masuk ke Panel Admin"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#393939] text-[11px] font-mono-tech text-[#8d8d8d]">
          Akses khusus administrator melalui domain terpisah.
        </div>
      </div>

      <div className="text-center font-mono-tech text-[11px] text-[#6f6f6f]">
        NUSANTARA DIGITAL TWIN 2045 · AUDIT LOG AKTIF
      </div>
    </div>
  );
}
