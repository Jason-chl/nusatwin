"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Map,
  SlidersHorizontal,
  BarChart3,
  GitCompare,
  Radio,
  FileText,
  UserCheck,
  UserPlus,
  Activity,
  Compass,
  Check,
} from "lucide-react";
import { Reveal } from "@/components/Reveal";

type HeroLayer = "traffic" | "flood" | "green";

const HERO_LAYERS: Record<
  HeroLayer,
  {
    label: string;
    polyColors: [string, string, string, string];
    metricLabel: string;
    metricValue: string;
    unit: string;
  }
> = {
  traffic: {
    label: "Lalu Lintas",
    polyColors: ["#0b6e5b", "#b45309", "#0b6e5b", "#1f2937"],
    metricLabel: "Indeks Kemacetan Pusat",
    metricValue: "74.2",
    unit: "/ 100",
  },
  flood: {
    label: "Risiko Banjir",
    polyColors: ["#0284c7", "#0369a1", "#1e3a8a", "#0b6e5b"],
    metricLabel: "Elevasi Rob Pesisir",
    metricValue: "148",
    unit: "cm",
  },
  green: {
    label: "Sabuk Hijau",
    polyColors: ["#10b981", "#0b6e5b", "#059669", "#047857"],
    metricLabel: "Tutupan Ruang Hijau",
    metricValue: "38.4",
    unit: "% luas",
  },
};

const TELEMETRY_STREAM = [
  { code: "IOT-SMG-FL01", loc: "Semarang Utara", val: "148 cm", status: "WASPADA" },
  { code: "IOT-SMG-TR01", loc: "Semarang Tengah", val: "87 idx", status: "KRITIS" },
  { code: "IOT-SMG-AQ01", loc: "Semarang Timur", val: "64.5 µg/m³", status: "WASPADA" },
  { code: "IOT-IKN-AQ01", loc: "KIPP IKN", val: "22.4 µg/m³", status: "NORMAL" },
  { code: "IOT-IKN-EN01", loc: "Hunian ASN Barat", val: "185 MW", status: "NORMAL" },
  { code: "IOT-IKN-FL01", loc: "Sepaku Timur", val: "68 cm", status: "NORMAL" },
];

const SIMULATION_SCENARIOS = [
  {
    id: "brt",
    code: "SCN-2045-01",
    region: "Kota Semarang",
    title: "Koridor BRT Listrik & TOD",
    desc: "Pengalihan 35% komuter ke angkutan massal berjalur khusus di koridor tengah kota.",
    base: { cong: 74, flood: 48, em: 910, liv: 62 },
    target2045: { cong: 46, flood: 45, em: 640, liv: 84 },
  },
  {
    id: "polder",
    code: "SCN-2045-02",
    region: "Semarang Utara & Timur",
    title: "Sabuk Hijau Mangrove & Polder",
    desc: "Rehabilitasi pesisir dan kolam retensi untuk menekan risiko rob dan genangan ekstrem.",
    base: { cong: 74, flood: 78, em: 880, liv: 58 },
    target2045: { cong: 69, flood: 36, em: 730, liv: 81 },
  },
  {
    id: "solar",
    code: "SCN-2045-03",
    region: "KIPP IKN Nusantara",
    title: "Microgrid Surya & Nol Emisi",
    desc: "Integrasi 75% energi terbarukan pada gedung pemerintahan dan kawasan hunian ASN.",
    base: { cong: 38, flood: 24, em: 167, liv: 80 },
    target2045: { cong: 29, flood: 19, em: 74, liv: 94 },
  },
];

const SUPPORTING_CAPS = [
  {
    code: "UC-04",
    title: "Prediksi Dampak",
    desc: "Evaluasi delta kemacetan, risiko banjir, emisi CO₂, beban energi, dan kelayakan huni.",
    icon: BarChart3,
  },
  {
    code: "UC-05",
    title: "Ekspor Laporan PDF",
    desc: "Unduh ringkasan eksekutif dan rincian per kecamatan dalam dokumen siap rapat.",
    icon: FileText,
  },
  {
    code: "UC-06",
    title: "Bandingkan Skenario",
    desc: "Bandingkan hingga 4 hasil simulasi secara berdampingan untuk keputusan objektif.",
    icon: GitCompare,
  },
  {
    code: "UC-07",
    title: "Ingest Data IoT",
    desc: "Validasi otomatis dan klasifikasi ambang batas data sensor banjir, lalu lintas, & udara.",
    icon: Radio,
  },
];

export default function LandingPage() {
  const [heroLayer, setHeroLayer] = useState<HeroLayer>("traffic");
  const [heroRegion, setHeroRegion] = useState<"SMG" | "IKN">("SMG");
  const [selectedScenarioIdx, setSelectedScenarioIdx] = useState(0);
  const [horizonYear, setHorizonYear] = useState(2035);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroLayer((prev) =>
        prev === "traffic" ? "flood" : prev === "flood" ? "green" : "traffic"
      );
    }, 5200);
    return () => clearInterval(timer);
  }, []);

  const layerCfg = HERO_LAYERS[heroLayer];
  const scenario = SIMULATION_SCENARIOS[selectedScenarioIdx];
  const progress = Math.max(0.1, (horizonYear - 2025) / 20);

  const projCong = Math.round(
    scenario.base.cong + (scenario.target2045.cong - scenario.base.cong) * progress
  );
  const projFlood = Math.round(
    scenario.base.flood + (scenario.target2045.flood - scenario.base.flood) * progress
  );
  const projEm = Math.round(
    scenario.base.em + (scenario.target2045.em - scenario.base.em) * progress
  );
  const projLiv = Math.round(
    scenario.base.liv + (scenario.target2045.liv - scenario.base.liv) * progress
  );

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-[#161616] flex flex-col">
      {/* Top Masthead */}
      <header className="h-14 bg-[#111312] text-white border-b border-[#262626] sticky top-0 z-50">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 bg-[#0b6e5b] text-white font-mono-tech text-[11px] font-semibold tracking-wider">
              NT
            </span>
            <span className="text-[16px] font-semibold tracking-tight">
              NusaTwin
            </span>
            <span className="hidden lg:inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#a8a8a8] border-l border-[#2e2e2e] pl-3">
              <span className="w-1.5 h-1.5 bg-[#34d399] animate-pulse" />
              <span>ENGINE v1.2 · AKTIF</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[13px] text-[#c6c6c6]">
            <a href="#simulasi" className="hover:text-white transition-colors">
              Simulator Interaktif
            </a>
            <a href="#kapabilitas" className="hover:text-white transition-colors">
              Alur Kerja
            </a>
            <a href="#wilayah" className="hover:text-white transition-colors">
              Wilayah Percontohan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/register"
              className="h-9 px-3.5 bg-[#202322] hover:bg-[#2d3130] border border-[#393939] text-[#f4f4f4] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Daftar</span>
            </Link>
            <Link
              href="/login"
              className="h-9 px-3.5 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Masuk</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section with Architectural Grid */}
      <section className="relative bg-white border-b border-[#e0e0e0] overflow-hidden lg:min-h-[calc(100vh-98px)] flex items-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.45]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ededed 1px, transparent 1px), linear-gradient(to bottom, #ededed 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#ebf5f2] border border-[#0b6e5b]/30 text-[#0b6e5b] font-mono-tech text-[11px] font-semibold">
              <Compass className="w-3.5 h-3.5" />
              <span>KEMBARAN DIGITAL NASIONAL // VISI 2045</span>
            </div>

            <h1 className="text-[36px] sm:text-[46px] lg:text-[50px] font-light leading-[1.1] tracking-[-0.02em] text-[#161616]">
              Simulasi Kebijakan{" "}
              <span className="font-semibold text-[#0b6e5b] whitespace-nowrap">
                Tata Ruang &amp; Kota
              </span>{" "}
              Berbasis Bukti.
            </h1>

            <p className="text-[16px] text-[#525252] leading-relaxed max-w-xl">
              Platform kembaran digital untuk menguji dampak kemacetan, risiko
              banjir rob, emisi karbon, dan beban energi hingga tahun 2045
              sebelum anggaran pembangunan dieksekusi di lapangan.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/register"
                className="h-11 px-6 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[14px] font-medium inline-flex items-center gap-2 transition-all hover:-translate-y-0.5"
              >
                <span>Daftar Akun & Mulai</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="h-11 px-5 bg-white hover:bg-[#f4f4f4] border border-[#c6c6c6] text-[#161616] text-[14px] font-medium inline-flex items-center gap-2 transition-colors"
              >
                <span>Masuk Workbench</span>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#e0e0e0]">
              <div>
                <div className="font-mono-tech text-[22px] font-semibold text-[#161616]">
                  2 Wilayah
                </div>
                <div className="text-[12px] text-[#525252]">
                  Semarang & IKN Sepaku
                </div>
              </div>
              <div>
                <div className="font-mono-tech text-[22px] font-semibold text-[#161616]">
                  10 Zona
                </div>
                <div className="text-[12px] text-[#525252]">
                  Poligon GIS Terkalibrasi
                </div>
              </div>
              <div>
                <div className="font-mono-tech text-[22px] font-semibold text-[#0b6e5b]">
                  2045
                </div>
                <div className="text-[12px] text-[#525252]">
                  Horizon Proyeksi
                </div>
              </div>
            </div>
          </div>

          {/* Right Interactive Live Twin Console */}
          <div
            className="lg:col-span-6 animate-fade-up"
            style={{ animationDelay: "140ms" }}
          >
            <div className="bg-[#111312] border border-[#2a2e2c] text-white shadow-[0_24px_60px_-15px_rgba(17,19,18,0.28)]">
              {/* Console Top Bar */}
              <div className="px-4 py-3 border-b border-[#262a28] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[#c6c6c6]">
                  <Activity className="w-3.5 h-3.5 text-[#34d399]" />
                  <span>
                    {heroRegion === "SMG"
                      ? "SMG-01 // KOTA SEMARANG"
                      : "IKN-01 // KIPP & SEPAKU"}
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHeroRegion("SMG")}
                    className={`px-2 py-0.5 font-mono-tech text-[10px] border transition-colors cursor-pointer ${
                      heroRegion === "SMG"
                        ? "bg-[#0b6e5b] border-[#0b6e5b] text-white"
                        : "bg-transparent border-[#393939] text-[#a8a8a8] hover:text-white"
                    }`}
                  >
                    SMG-01
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroRegion("IKN")}
                    className={`px-2 py-0.5 font-mono-tech text-[10px] border transition-colors cursor-pointer ${
                      heroRegion === "IKN"
                        ? "bg-[#0b6e5b] border-[#0b6e5b] text-white"
                        : "bg-transparent border-[#393939] text-[#a8a8a8] hover:text-white"
                    }`}
                  >
                    IKN-01
                  </button>
                </div>
              </div>

              {/* Layer Switcher Strip inside Hero Preview */}
              <div className="px-4 py-2 bg-[#181b1a] border-b border-[#262a28] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(Object.keys(HERO_LAYERS) as HeroLayer[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHeroLayer(key)}
                      className={`px-2.5 py-1 text-[11px] font-mono-tech transition-colors cursor-pointer ${
                        heroLayer === key
                          ? "bg-white text-[#161616] font-semibold"
                          : "text-[#a8a8a8] hover:text-white"
                      }`}
                    >
                      {HERO_LAYERS[key].label}
                    </button>
                  ))}
                </div>
                <span className="font-mono-tech text-[10px] text-[#34d399] hidden sm:inline">
                  EPSG:4326
                </span>
              </div>

              {/* Animated Vector Twin Viewport */}
              <div className="relative h-[270px] bg-[#161918] overflow-hidden">
                <div className="absolute inset-x-0 h-14 bg-gradient-to-b from-transparent via-[#0b6e5b]/20 to-transparent animate-scan-line pointer-events-none" />

                <svg
                  viewBox="0 0 560 270"
                  className="w-full h-full"
                  aria-label="Visualisasi interaktif peta digital twin"
                >
                  <defs>
                    <pattern
                      id="heroCartoGrid"
                      width="28"
                      height="28"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 28 0 L 0 0 0 28"
                        fill="none"
                        stroke="#232826"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="560" height="270" fill="url(#heroCartoGrid)" />

                  {heroRegion === "SMG" ? (
                    <>
                      <polygon
                        points="75,50 205,40 225,125 90,138"
                        fill={layerCfg.polyColors[0]}
                        fillOpacity="0.28"
                        stroke={layerCfg.polyColors[0]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                      <polygon
                        points="205,40 355,52 338,148 225,125"
                        fill={layerCfg.polyColors[1]}
                        fillOpacity="0.28"
                        stroke={layerCfg.polyColors[1]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                      <polygon
                        points="355,52 485,72 468,180 338,148"
                        fill={layerCfg.polyColors[2]}
                        fillOpacity="0.24"
                        stroke={layerCfg.polyColors[2]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                      <polygon
                        points="90,138 225,125 338,148 302,222 115,210"
                        fill={layerCfg.polyColors[3]}
                        fillOpacity="0.35"
                        stroke="#525252"
                        strokeWidth="1.2"
                        className="transition-all duration-500"
                      />
                    </>
                  ) : (
                    <>
                      <polygon
                        points="110,48 265,48 265,138 110,138"
                        fill={layerCfg.polyColors[0]}
                        fillOpacity="0.28"
                        stroke={layerCfg.polyColors[0]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                      <polygon
                        points="265,48 440,56 440,144 265,138"
                        fill={layerCfg.polyColors[1]}
                        fillOpacity="0.28"
                        stroke={layerCfg.polyColors[1]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                      <polygon
                        points="145,138 405,144 385,222 165,222"
                        fill={layerCfg.polyColors[2]}
                        fillOpacity="0.24"
                        stroke={layerCfg.polyColors[2]}
                        strokeWidth="1.5"
                        className="transition-all duration-500"
                      />
                    </>
                  )}

                  {/* Flowing Transit Corridor */}
                  <path
                    d="M 95 170 Q 240 88 445 122"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="2.2"
                    className="animate-draw-path"
                  />
                  <path
                    d="M 95 170 Q 240 88 445 122"
                    fill="none"
                    stroke="#ffffff"
                    strokeOpacity="0.6"
                    strokeWidth="1.5"
                    className="animate-dash-flow"
                  />

                  {/* Pulsing Sensors */}
                  <g transform="translate(160, 95)">
                    <circle r="11" fill="#0b6e5b" className="animate-pulse-ring" />
                    <circle r="4.5" fill="#34d399" stroke="#111312" strokeWidth="1.5" />
                  </g>
                  <g transform="translate(278, 96)">
                    <circle r="11" fill="#da1e28" className="animate-pulse-ring" />
                    <circle r="4.5" fill="#ff6b6b" stroke="#111312" strokeWidth="1.5" />
                  </g>
                  <g transform="translate(402, 120)">
                    <circle r="11" fill="#0b6e5b" className="animate-pulse-ring" />
                    <circle r="4.5" fill="#34d399" stroke="#111312" strokeWidth="1.5" />
                  </g>
                </svg>

                {/* Floating Telemetry Readout inside Viewport */}
                <div className="absolute bottom-3 left-3 right-3 bg-[#111312]/90 border border-[#2f3533] px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="font-mono-tech text-[10px] text-[#a8a8a8] uppercase">
                      {layerCfg.metricLabel}
                    </div>
                    <div className="font-mono-tech text-[18px] font-semibold text-white">
                      {layerCfg.metricValue}{" "}
                      <span className="text-[11px] font-normal text-[#a8a8a8]">
                        {layerCfg.unit}
                      </span>
                    </div>
                  </div>
                  <Link
                    href="/peta"
                    className="px-3 py-1.5 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Buka Peta Penuh</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Telemetry Marquee Strip */}
      <div className="bg-[#111312] text-white border-b border-[#262626] overflow-hidden py-2.5">
        <div className="animate-marquee">
          {[...TELEMETRY_STREAM, ...TELEMETRY_STREAM].map((item, idx) => (
            <div
              key={`${item.code}-${idx}`}
              className="flex items-center gap-3 px-6 border-r border-[#262626] whitespace-nowrap font-mono-tech text-[11px]"
            >
              <span className="text-[#8d8d8d]">{item.code}</span>
              <span className="text-white font-medium">{item.loc}</span>
              <span className="text-[#34d399] font-semibold">{item.val}</span>
              <span
                className={`px-1.5 py-0.5 text-[9px] font-semibold ${
                  item.status === "KRITIS"
                    ? "bg-[#da1e28] text-white"
                    : item.status === "WASPADA"
                    ? "bg-[#b45309] text-white"
                    : "bg-[#0b6e5b] text-white"
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive What-If Simulator Showcase */}
      <section id="simulasi" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-16 w-full">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0b6e5b] font-semibold">
                SIMULATOR INTERAKTIF // WHAT-IF ENGINE
              </div>
              <h2 className="text-[28px] font-semibold text-[#161616] mt-1">
                Uji Dampak Kebijakan Hingga Tahun {horizonYear}
              </h2>
            </div>
            <div className="text-[13px] text-[#525252]">
              Pilih skenario kebijakan dan geser tahun horizon untuk melihat proyeksi langsung.
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#e0e0e0]">
            {/* Left Scenario Selector + Year Slider */}
            <div className="lg:col-span-5 p-6 border-b lg:border-b-0 lg:border-r border-[#e0e0e0] flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                {SIMULATION_SCENARIOS.map((item, idx) => {
                  const active = idx === selectedScenarioIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedScenarioIdx(idx)}
                      className={`w-full text-left p-4 border transition-all cursor-pointer ${
                        active
                          ? "bg-[#ebf5f2] border-[#0b6e5b]"
                          : "bg-[#fafafa] border-[#e0e0e0] hover:bg-[#f4f4f4]"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono-tech text-[11px] font-semibold text-[#0b6e5b]">
                          {item.code} · {item.region}
                        </span>
                        {active && <Check className="w-4 h-4 text-[#0b6e5b]" />}
                      </div>
                      <div className="text-[14px] font-semibold text-[#161616]">
                        {item.title}
                      </div>
                      <p className="text-[12px] text-[#525252] mt-1">
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#e0e0e0]">
                <div className="flex items-center justify-between text-[13px] mb-2">
                  <span className="font-medium text-[#161616]">
                    Horizon Tahun Proyeksi
                  </span>
                  <span className="font-mono-tech font-semibold text-[16px] text-[#0b6e5b]">
                    {horizonYear}
                  </span>
                </div>
                <input
                  type="range"
                  min={2027}
                  max={2045}
                  step={1}
                  value={horizonYear}
                  onChange={(e) => setHorizonYear(Number(e.target.value))}
                  aria-label="Horizon Tahun Proyeksi"
                  className="w-full accent-[#0b6e5b] cursor-pointer"
                />
                <div className="flex justify-between font-mono-tech text-[10px] text-[#6f6f6f] mt-1">
                  <span>2027</span>
                  <span>2035</span>
                  <span>2040</span>
                  <span>2045</span>
                </div>
              </div>
            </div>

            {/* Right Animated Projection Readout */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between bg-[#fafafa]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <ProjectionMetric
                  label="Indeks Kemacetan"
                  before={scenario.base.cong}
                  after={projCong}
                  unit="idx"
                  lowerIsBetter
                />
                <ProjectionMetric
                  label="Risiko Banjir & Rob"
                  before={scenario.base.flood}
                  after={projFlood}
                  unit="idx"
                  lowerIsBetter
                />
                <ProjectionMetric
                  label="Emisi Karbon"
                  before={scenario.base.em}
                  after={projEm}
                  unit="kt CO₂"
                  lowerIsBetter
                />
                <ProjectionMetric
                  label="Skor Kelayakan Huni"
                  before={scenario.base.liv}
                  after={projLiv}
                  unit="/100"
                  lowerIsBetter={false}
                />
              </div>

              <div className="mt-6 pt-5 border-t border-[#e0e0e0] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12px] text-[#525252]">
                  Ingin mengatur parameter anggaran, sabuk hijau, dan ekspor PDF?
                </span>
                <Link
                  href="/skenario"
                  className="h-9 px-4 bg-[#161616] hover:bg-[#262626] text-white text-[12px] font-medium inline-flex items-center gap-2 transition-colors"
                >
                  <span>Buka Simulator Penuh</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Workflows Section */}
      <section id="kapabilitas" className="bg-white border-y border-[#e0e0e0] py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#0b6e5b] font-semibold">
                  ALUR KERJA WORKBENCH
                </div>
                <h2 className="text-[28px] font-semibold text-[#161616] mt-1">
                  Dirancang untuk Perencana & Pimpinan Daerah
                </h2>
              </div>
              <Link
                href="/peta"
                className="text-[13px] font-medium text-[#0b6e5b] hover:underline inline-flex items-center gap-1"
              >
                <span>Masuk ke Peta Wilayah</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-px bg-[#e0e0e0] border border-[#e0e0e0]">
            <div className="lg:col-span-6 bg-white p-6 sm:p-7 flex flex-col justify-between hover:bg-[#fafafa] transition-colors">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono-tech text-[11px] font-semibold px-2 py-0.5 bg-[#0b6e5b] text-white">
                    UC-01 // PEMANTAUAN SPASIAL
                  </span>
                  <Map className="w-4 h-4 text-[#0b6e5b]" />
                </div>
                <h3 className="text-[20px] font-semibold text-[#161616]">
                  Peta Kondisi Wilayah & Telemetri IoT
                </h3>
                <p className="text-[14px] text-[#525252] mt-2 leading-relaxed">
                  Visualisasi choropleth interaktif berbasis OpenStreetMap &
                  MapLibre untuk kepadatan penduduk, indeks kemacetan, risiko
                  banjir rob, dan lahan terbangun beserta titik sensor lapangan.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#e0e0e0] flex items-center justify-between text-[12px]">
                <span className="font-mono-tech text-[#6f6f6f]">
                  Aktor: Pimpinan, Perencana
                </span>
                <Link
                  href="/peta"
                  className="font-semibold text-[#0b6e5b] hover:underline"
                >
                  Buka Peta →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white p-6 sm:p-7 flex flex-col justify-between hover:bg-[#fafafa] transition-colors">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono-tech text-[11px] font-semibold px-2 py-0.5 bg-[#161616] text-white">
                    UC-02 & UC-03 // MESIN WHAT-IF
                  </span>
                  <SlidersHorizontal className="w-4 h-4 text-[#0b6e5b]" />
                </div>
                <h3 className="text-[20px] font-semibold text-[#161616]">
                  Perancangan Skenario & Simulasi Kebijakan
                </h3>
                <p className="text-[14px] text-[#525252] mt-2 leading-relaxed">
                  Uji intervensi koridor BRT, sabuk hijau mangrove, microgrid
                  surya, atau tata ruang campuran dengan proyeksi otomatis
                  hingga tahun 2045 sebelum anggaran dieksekusi.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-[#e0e0e0] flex items-center justify-between text-[12px]">
                <span className="font-mono-tech text-[#6f6f6f]">
                  Aktor: Perencana Bappeda
                </span>
                <Link
                  href="/skenario"
                  className="font-semibold text-[#0b6e5b] hover:underline"
                >
                  Buat Skenario →
                </Link>
              </div>
            </div>

            {SUPPORTING_CAPS.map((uc) => {
              const Icon = uc.icon;
              return (
                <div
                  key={uc.code}
                  className="lg:col-span-3 bg-white p-5 hover:bg-[#fafafa] transition-colors"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="font-mono-tech text-[11px] font-semibold text-[#0b6e5b]">
                      {uc.code}
                    </span>
                    <Icon className="w-4 h-4 text-[#525252]" />
                  </div>
                  <h3 className="text-[14px] font-semibold text-[#161616]">
                    {uc.title}
                  </h3>
                  <p className="text-[12px] text-[#525252] mt-1.5 leading-relaxed">
                    {uc.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pilot Regions & Onboarding CTA */}
      <section id="wilayah" className="max-w-[1440px] mx-auto px-4 sm:px-6 py-16 w-full">
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#e0e0e0] p-6 sm:p-7">
              <div className="font-mono-tech text-[11px] text-[#0b6e5b] font-semibold mb-1">
                WILAYAH PERCONTOHAN MVP
              </div>
              <h2 className="text-[22px] font-semibold text-[#161616] mb-5">
                Dua Wilayah Uji Coba Terkalibrasi
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#f4f4f4] border border-[#e0e0e0] p-4 flex flex-col justify-between">
                  <div>
                    <div className="font-mono-tech text-[11px] text-[#525252]">
                      SMG-01 · JAWA TENGAH
                    </div>
                    <div className="text-[16px] font-semibold text-[#161616] mt-1">
                      Kota Semarang
                    </div>
                    <p className="text-[12px] text-[#525252] mt-1.5">
                      6 zona kecamatan dengan fokus mitigasi banjir rob pesisir
                      dan koridor BRT perkotaan.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#e0e0e0] flex items-center justify-between text-[11px] font-mono-tech">
                    <span className="text-[#525252]">1,69 jt jiwa · 373,7 km²</span>
                    <Link href="/peta" className="text-[#0b6e5b] font-semibold hover:underline">
                      Peta →
                    </Link>
                  </div>
                </div>

                <div className="bg-[#f4f4f4] border border-[#e0e0e0] p-4 flex flex-col justify-between">
                  <div>
                    <div className="font-mono-tech text-[11px] text-[#525252]">
                      IKN-01 · KALIMANTAN TIMUR
                    </div>
                    <div className="text-[16px] font-semibold text-[#161616] mt-1">
                      IKN Nusantara (KIPP & Sepaku)
                    </div>
                    <p className="text-[12px] text-[#525252] mt-1.5">
                      4 zona inti pemerintahan & koridor ekologi dengan fokus
                      microgrid surya dan kota hutan.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#e0e0e0] flex items-center justify-between text-[11px] font-mono-tech">
                    <span className="text-[#525252]">203 rb jiwa · 256,1 km²</span>
                    <Link href="/peta" className="text-[#0b6e5b] font-semibold hover:underline">
                      Peta →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#0b6e5b] text-white p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="font-mono-tech text-[11px] text-white/80 mb-1">
                  MULAI PENGGUNAAN
                </div>
                <h2 className="text-[24px] font-semibold leading-snug">
                  Daftarkan Akun Instansi Anda Sekarang
                </h2>
                <p className="text-[13px] text-white/85 mt-2.5 leading-relaxed">
                  Buat akun Perencana atau Pimpinan terlebih dahulu agar profil
                  Anda tersimpan di database sebelum masuk ke workbench simulasi.
                </p>
              </div>

              <div className="space-y-2.5 mt-6">
                <Link
                  href="/register"
                  className="w-full h-11 px-4 bg-[#111312] hover:bg-[#222625] text-white text-[13px] font-medium flex items-center justify-between transition-colors"
                >
                  <span>Daftar Akun Baru (Register)</span>
                  <UserPlus className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="w-full h-11 px-4 bg-white hover:bg-[#f4f4f4] text-[#161616] text-[13px] font-medium flex items-center justify-between transition-colors"
                >
                  <span>Masuk dengan Akun Terdaftar</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <footer className="mt-auto border-t border-[#e0e0e0] bg-white py-4 px-4 sm:px-6 text-[12px] text-[#525252]">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono-tech font-semibold text-[#161616]">
            NUSANTARA DIGITAL TWIN 2045
          </span>
          <span>
            Tugas Program Design Method — Simulasi Kebijakan & Pembangunan Nasional
          </span>
        </div>
      </footer>
    </div>
  );
}

function ProjectionMetric({
  label,
  before,
  after,
  unit,
  lowerIsBetter,
}: {
  label: string;
  before: number;
  after: number;
  unit: string;
  lowerIsBetter: boolean;
}) {
  const diff = after - before;
  const improved = lowerIsBetter ? diff <= 0 : diff >= 0;
  const maxRef = Math.max(before, after, 100);
  const pct = Math.min(100, Math.max(8, Math.round((after / maxRef) * 100)));

  return (
    <div className="bg-white border border-[#e0e0e0] p-4">
      <div className="flex items-center justify-between text-[12px] text-[#525252] mb-1">
        <span>{label}</span>
        <span
          className={`font-mono-tech font-semibold ${
            improved ? "text-[#0b6e5b]" : "text-[#da1e28]"
          }`}
        >
          {diff > 0 ? `+${diff}` : diff} {unit}
        </span>
      </div>
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="font-mono-tech text-[24px] font-semibold text-[#161616]">
          {after}{" "}
          <span className="text-[11px] font-normal text-[#6f6f6f]">{unit}</span>
        </span>
        <span className="font-mono-tech text-[11px] text-[#6f6f6f]">
          Awal: {before}
        </span>
      </div>
      <div className="h-1.5 bg-[#e0e0e0]">
        <div
          className={`h-full transition-all duration-300 ${
            improved ? "bg-[#0b6e5b]" : "bg-[#b45309]"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
