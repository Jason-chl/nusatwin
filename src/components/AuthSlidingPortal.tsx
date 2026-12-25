"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Compass,
} from "lucide-react";
import { useRole } from "@/components/RoleContext";

type AuthMode = "login" | "register";

export function AuthSlidingPortal({ initialMode }: { initialMode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registeredEmail = searchParams.get("registered");
  const { setSessionUser } = useRole();

  const [mode, setMode] = useState<AuthMode>(initialMode);

  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regUnit, setRegUnit] = useState("");
  const [regRole, setRegRole] = useState<"planner" | "leader">("planner");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirm, setRegConfirm] = useState("");
  const [showRegPw, setShowRegPw] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    if (registeredEmail) {
      setLoginEmail(registeredEmail);
      setMode("login");
    }
  }, [registeredEmail]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLoginError(null);
    setRegError(null);
    if (typeof window !== "undefined") {
      window.history.replaceState(
        null,
        "",
        next === "register" ? "/register" : "/login"
      );
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          portal: "user",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error ?? "Gagal masuk.");
      } else {
        setSessionUser(data.user);
        router.push("/peta");
      }
    } catch {
      setLoginError("Terjadi kesalahan jaringan.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setRegSuccess(null);

    if (regPassword !== regConfirm) {
      setRegError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setRegLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          unit: regUnit,
          role: regRole,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRegError(data.error ?? "Gagal mendaftarkan akun.");
      } else {
        const createdEmail = regEmail;
        setRegSuccess(
          `Akun ${createdEmail} tersimpan di database. Menggeser ke panel masuk...`
        );
        setLoginEmail(createdEmail);
        setLoginPassword("");
        setRegName("");
        setRegEmail("");
        setRegPassword("");
        setRegConfirm("");
        setTimeout(() => {
          setRegSuccess(null);
          switchMode("login");
        }, 1100);
      }
    } catch {
      setRegError("Terjadi kesalahan jaringan.");
    } finally {
      setRegLoading(false);
    }
  };

  const isRegister = mode === "register";

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-[#161616] flex flex-col justify-between p-4 sm:p-8 relative overflow-hidden">
      {/* Subtle Cartographic Grid Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #e0e0e0 1px, transparent 1px), linear-gradient(to bottom, #e0e0e0 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 max-w-[1060px] w-full mx-auto flex items-center justify-between py-2">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[12px] font-mono-tech text-[#525252] hover:text-[#161616] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BERANDA</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 bg-[#0b6e5b] text-white font-mono-tech text-[11px] font-semibold">
            NT
          </span>
          <span className="text-[13px] font-semibold tracking-tight text-[#161616]">
            NusaTwin
          </span>
        </div>
      </header>

      {/* Main Sliding Auth Container */}
      <main className="relative z-10 flex-1 flex items-center justify-center py-6">
        <div className="w-full max-w-[1060px] bg-white border border-[#d4d4d4] shadow-[0_24px_64px_-16px_rgba(22,22,22,0.12)] relative overflow-hidden lg:min-h-[630px]">
          {/* Mobile Segmented Switcher */}
          <div className="lg:hidden grid grid-cols-2 border-b border-[#e0e0e0] bg-[#f4f4f4] p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`py-2.5 text-[13px] font-medium transition-all ${
                !isRegister
                  ? "bg-white text-[#161616] shadow-xs"
                  : "text-[#525252]"
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`py-2.5 text-[13px] font-medium transition-all ${
                isRegister
                  ? "bg-white text-[#161616] shadow-xs"
                  : "text-[#525252]"
              }`}
            >
              Daftar Akun
            </button>
          </div>

          {/* Desktop 2-Column Forms + Sliding Overlay */}
          <div className="relative w-full lg:h-[630px] grid grid-cols-1 lg:grid-cols-2">
            {/* LEFT SLOT: LOGIN FORM */}
            <div
              className={`p-7 sm:p-10 lg:p-12 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isRegister
                  ? "hidden lg:flex lg:opacity-0 lg:-translate-x-6 lg:pointer-events-none"
                  : "flex opacity-100 translate-x-0"
              }`}
            >
              <div className="max-w-sm w-full mx-auto">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0b6e5b] font-semibold mb-1.5">
                  PORTAL PENGGUNA // MASUK
                </div>
                <h1 className="text-[26px] font-semibold tracking-tight text-[#161616]">
                  Masuk ke Workbench
                </h1>
                <p className="text-[13px] text-[#525252] mt-1 mb-6">
                  Gunakan email yang sudah terdaftar di database instansi.
                </p>

                {registeredEmail && !loginError && (
                  <div className="mb-4 p-3 bg-[#ebf5f2] border border-[#0b6e5b]/30 text-[#085445] text-[12px] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      Akun <strong>{registeredEmail}</strong> siap digunakan. Silakan masukkan kata sandi.
                    </span>
                  </div>
                )}

                {loginError && (
                  <div className="mb-4 p-3 bg-[#fff1f1] border border-[#da1e28]/30 text-[#a2191f] text-[12px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-[12px] font-medium text-[#525252] mb-1.5">
                      Email Terdaftar
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="nama@instansi.go.id"
                      className="w-full h-11 px-3.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px] transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#525252] mb-1.5">
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <input
                        type={showLoginPw ? "text" : "password"}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full h-11 pl-3.5 pr-10 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPw(!showLoginPw)}
                        aria-label="Tampilkan kata sandi"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6f6f6f] hover:text-[#161616]"
                      >
                        {showLoginPw ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loginLoading}
                    className="w-full h-11 bg-[#0b6e5b] hover:bg-[#085445] disabled:bg-[#c6c6c6] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                  >
                    <span>
                      {loginLoading ? "Memverifikasi..." : "Masuk ke Workbench"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="mt-6 pt-4 border-t border-[#e0e0e0] flex items-center justify-between text-[12px] text-[#525252]">
                  <span>Belum punya akun?</span>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-semibold text-[#0b6e5b] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Daftar Sekarang</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT SLOT: REGISTER FORM */}
            <div
              className={`p-7 sm:p-10 lg:p-11 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                !isRegister
                  ? "hidden lg:flex lg:opacity-0 lg:translate-x-6 lg:pointer-events-none"
                  : "flex opacity-100 translate-x-0"
              }`}
            >
              <div className="max-w-sm w-full mx-auto">
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0b6e5b] font-semibold mb-1.5">
                  PORTAL PENGGUNA // REGISTRASI
                </div>
                <h1 className="text-[26px] font-semibold tracking-tight text-[#161616]">
                  Daftar Akun Baru
                </h1>
                <p className="text-[13px] text-[#525252] mt-1 mb-5">
                  Data disimpan langsung ke database untuk akses simulasi.
                </p>

                {regError && (
                  <div className="mb-3.5 p-3 bg-[#fff1f1] border border-[#da1e28]/30 text-[#a2191f] text-[12px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{regError}</span>
                  </div>
                )}

                {regSuccess && (
                  <div className="mb-3.5 p-3 bg-[#ebf5f2] border border-[#0b6e5b]/30 text-[#085445] text-[12px] flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{regSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-medium text-[#525252] mb-1">
                        Nama Lengkap
                      </label>
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="Budi Santoso, S.T."
                        className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-medium text-[#525252] mb-1">
                        Peran
                      </label>
                      <select
                        value={regRole}
                        onChange={(e) =>
                          setRegRole(e.target.value as "planner" | "leader")
                        }
                        className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
                      >
                        <option value="planner">Perencana</option>
                        <option value="leader">Pimpinan</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#525252] mb-1">
                      Email Instansi / Pribadi
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nama@instansi.go.id"
                      className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-medium text-[#525252] mb-1">
                      Unit Kerja / Instansi
                    </label>
                    <input
                      type="text"
                      required
                      value={regUnit}
                      onChange={(e) => setRegUnit(e.target.value)}
                      placeholder="Bappeda Kota Semarang"
                      className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-medium text-[#525252] mb-1">
                        Kata Sandi
                      </label>
                      <div className="relative">
                        <input
                          type={showRegPw ? "text" : "password"}
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min. 6 karakter"
                          className="w-full h-10 pl-3 pr-9 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPw(!showRegPw)}
                          aria-label="Tampilkan kata sandi"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6f6f6f] hover:text-[#161616]"
                        >
                          {showRegPw ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] font-medium text-[#525252] mb-1">
                        Konfirmasi Sandi
                      </label>
                      <input
                        type={showRegPw ? "text" : "password"}
                        required
                        minLength={6}
                        value={regConfirm}
                        onChange={(e) => setRegConfirm(e.target.value)}
                        placeholder="Ulangi sandi"
                        className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:bg-[#fafafa] focus:outline-none text-[13px]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full h-11 bg-[#0b6e5b] hover:bg-[#085445] disabled:bg-[#c6c6c6] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] mt-1"
                  >
                    <span>
                      {regLoading ? "Menyimpan..." : "Daftar & Simpan Akun"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="mt-5 pt-4 border-t border-[#e0e0e0] flex items-center justify-between text-[12px] text-[#525252]">
                  <span>Sudah terdaftar?</span>
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-[#0b6e5b] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Masuk ke Akun</span>
                  </button>
                </div>
              </div>
            </div>

            {/* SLIDING OVERLAY PANEL (Desktop lg+) */}
            <div
              className={`hidden lg:block absolute top-0 left-0 w-1/2 h-full z-20 bg-[#161616] text-white overflow-hidden transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isRegister ? "translate-x-0" : "translate-x-full"
              }`}
            >
              {/* Animated Dark Cartographic Grid */}
              <div
                className="absolute inset-0 opacity-25"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #393939 1px, transparent 1px), linear-gradient(to bottom, #393939 1px, transparent 1px)",
                  backgroundSize: "32px 32px",
                }}
              />
              <div className="absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-[#0b6e5b]/20 to-transparent animate-scan-line pointer-events-none" />

              {/* Decorative Animated SVG Trajectory */}
              <svg
                viewBox="0 0 420 180"
                className="absolute bottom-20 left-0 w-full opacity-45 pointer-events-none"
                aria-hidden="true"
              >
                <path
                  d="M -10 150 Q 95 75 205 115 T 430 55"
                  fill="none"
                  stroke="#0b6e5b"
                  strokeWidth="2"
                />
                <path
                  d="M -10 150 Q 95 75 205 115 T 430 55"
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="1.5"
                  className="animate-dash-flow"
                />
                <g transform="translate(205, 115)">
                  <circle r="11" fill="#0b6e5b" className="animate-pulse-ring" />
                  <circle r="4" fill="#34d399" />
                </g>
              </svg>

              {/* Inner Sliding Content Container (200% width, slides opposite) */}
              <div
                className={`relative z-10 w-[200%] h-full flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isRegister ? "translate-x-0" : "-translate-x-1/2"
                }`}
              >
                {/* Overlay Panel when Register is active (sits on left) */}
                <div className="w-1/2 h-full p-12 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] text-[#34d399] mb-6">
                      <Compass className="w-4 h-4" />
                      <span>KEMBARAN DIGITAL NASIONAL</span>
                    </div>
                    <h2 className="text-[34px] font-light leading-tight">
                      Sudah Memiliki{" "}
                      <span className="font-semibold text-[#34d399]">
                        Akun Terdaftar?
                      </span>
                    </h2>
                    <p className="text-[14px] text-[#c6c6c6] mt-4 leading-relaxed max-w-sm">
                      Geser kembali ke panel masuk untuk melanjutkan analisis spasial Kota Semarang dan IKN Nusantara.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="h-11 px-6 bg-white hover:bg-[#f4f4f4] text-[#161616] text-[13px] font-semibold inline-flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Masuk ke Akun Saya</span>
                    </button>
                    <div className="font-mono-tech text-[11px] text-[#a8a8a8]">
                      AUTENTIKASI TERVERIFIKASI DATABASE
                    </div>
                  </div>
                </div>

                {/* Overlay Panel when Login is active (sits on right) */}
                <div className="w-1/2 h-full p-12 flex flex-col justify-between">
                  <div>
                    <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] text-[#34d399] mb-6">
                      <Compass className="w-4 h-4" />
                      <span>VISI INDONESIA 2045</span>
                    </div>
                    <h2 className="text-[34px] font-light leading-tight">
                      Baru Pertama Kali{" "}
                      <span className="font-semibold text-[#34d399]">
                        Menggunakan Platform?
                      </span>
                    </h2>
                    <p className="text-[14px] text-[#c6c6c6] mt-4 leading-relaxed max-w-sm">
                      Daftarkan akun Perencana atau Pimpinan Anda terlebih dahulu agar tercatat di database sebelum mengakses workbench.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="h-11 px-6 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[13px] font-semibold inline-flex items-center gap-2.5 transition-all cursor-pointer"
                    >
                      <span>Buat Akun Baru</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <div className="font-mono-tech text-[11px] text-[#a8a8a8]">
                      GIS · SIMULASI WHAT-IF · LAPORAN PDF
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-[1060px] w-full mx-auto py-2 flex items-center justify-between text-[11px] font-mono-tech text-[#6f6f6f]">
        <span>NUSANTARA DIGITAL TWIN 2045</span>
        <span>PORTAL PENGGUNA</span>
      </footer>
    </div>
  );
}
