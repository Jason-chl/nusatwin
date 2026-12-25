"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Play, Plus, ArrowRight, Lock, CheckCircle2 } from "lucide-react";
import { useRole } from "@/components/RoleContext";
import type { RegionGeoJSON, ScenarioType } from "@/types";

interface RegionItem {
  id: string;
  code: string;
  name: string;
  geojson: RegionGeoJSON;
}

interface ScenarioItem {
  id: string;
  code: string;
  name: string;
  type: ScenarioType;
  description: string;
  createdAt: string;
  region: { id: string; code: string; name: string };
  createdBy: { name: string; role: string };
  parameters: {
    targetDistrict: string;
    intensityPct: number;
    budgetTrillionIdr: number;
    implementationYear: number;
    greenBufferPct: number;
    transitShiftPct: number;
    renewableSharePct: number;
  };
  runs: Array<{
    id: string;
    runCode: string;
    status: string;
    horizonYear: number;
    results: Array<{ livabilityScore: number }>;
  }>;
}

const TYPE_LABELS: Record<ScenarioType, string> = {
  transit_corridor: "Koridor BRT / MRT & TOD",
  green_flood_buffer: "Sabuk Hijau & Mitigasi Banjir",
  road_expansion: "Pelebaran / Jalan Arteri Baru",
  mixed_zoning: "Tata Ruang Campuran (Mixed-Use)",
  solar_grid: "Microgrid Surya & Transisi Energi",
};

export default function ScenarioPage() {
  const { canEditScenario, canRunSimulation } = useRole();
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [horizonYear, setHorizonYear] = useState<number>(2035);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  // Form state (UC-02)
  const [name, setName] = useState("");
  const [regionId, setRegionId] = useState("");
  const [type, setType] = useState<ScenarioType>("transit_corridor");
  const [description, setDescription] = useState("");
  const [targetDistrict, setTargetDistrict] = useState("ALL");
  const [intensityPct, setIntensityPct] = useState(75);
  const [budgetTrillionIdr, setBudgetTrillionIdr] = useState(3.5);
  const [implementationYear, setImplementationYear] = useState(2027);
  const [greenBufferPct, setGreenBufferPct] = useState(20);
  const [transitShiftPct, setTransitShiftPct] = useState(30);
  const [renewableSharePct, setRenewableSharePct] = useState(35);

  const loadData = async () => {
    const [rRes, sRes] = await Promise.all([
      fetch("/api/regions").then((r) => r.json()),
      fetch("/api/scenarios").then((r) => r.json()),
    ]);
    const rList: RegionItem[] = rRes.regions ?? [];
    setRegions(rList);
    if (rList.length > 0 && !regionId) {
      setRegionId(rList[0].id);
    }
    setScenarios(sRes.scenarios ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeRegion = regions.find((r) => r.id === regionId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditScenario) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          regionId,
          type,
          description,
          parameters: {
            targetDistrict,
            intensityPct,
            budgetTrillionIdr,
            implementationYear,
            greenBufferPct,
            transitShiftPct,
            renewableSharePct,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          msg: data.error ?? "Gagal menyimpan skenario.",
        });
      } else {
        setFeedback({
          type: "ok",
          msg: `Skenario ${data.scenario.code} berhasil disimpan. Siap dijalankan pada UC-03.`,
        });
        setName("");
        setDescription("");
        await loadData();
      }
    } catch {
      setFeedback({ type: "err", msg: "Terjadi kesalahan jaringan." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunSimulation = async (scenarioId: string) => {
    if (!canRunSimulation) return;
    setRunningId(scenarioId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/scenarios/${scenarioId}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ horizonYear }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: data.error ?? "Simulasi gagal." });
      } else {
        setFeedback({
          type: "ok",
          msg: `Simulasi ${data.run.runCode} selesai (Horizon ${horizonYear}). Lihat hasil di halaman Prediksi Dampak.`,
        });
        await loadData();
      }
    } catch {
      setFeedback({ type: "err", msg: "Gagal menghubungi mesin simulasi." });
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div className="bg-white border border-[#e0e0e0] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
            UC-02 & UC-03 / Perancangan & Eksekusi Kebijakan
          </div>
          <h1 className="text-[18px] font-semibold text-[#161616]">
            Skenario Kebijakan & Simulasi What-If
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-[12px] text-[#525252] flex items-center gap-2">
            <span>Horizon Proyeksi:</span>
            <select
              value={horizonYear}
              onChange={(e) => setHorizonYear(Number(e.target.value))}
              className="h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#161616] font-mono-tech text-[13px] font-medium"
            >
              <option value={2030}>2030</option>
              <option value={2035}>2035</option>
              <option value={2040}>2040</option>
              <option value={2045}>2045</option>
            </select>
          </label>
          <Link
            href="/hasil"
            className="h-9 px-3.5 bg-[#161616] text-white text-[13px] font-medium inline-flex items-center gap-2 hover:bg-[#262626]"
          >
            <span>Lihat Hasil</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 border text-[13px] flex items-center gap-2 ${
            feedback.type === "ok"
              ? "bg-[#ebf5f2] border-[#0b6e5b] text-[#085445]"
              : "bg-[#fff1f1] border-[#da1e28] text-[#a2191f]"
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: UC-02 Form */}
        <section className="lg:col-span-5 bg-white border border-[#e0e0e0] p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#e0e0e0]">
            <h2 className="text-[15px] font-semibold text-[#161616]">
              Masukkan Skenario Baru (UC-02)
            </h2>
            {!canEditScenario && (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-[#b45309]">
                <Lock className="w-3 h-3" /> Mode Baca (Pimpinan)
              </span>
            )}
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-[12px] text-[#525252] mb-1">
                Nama Skenario Kebijakan
              </label>
              <input
                type="text"
                required
                disabled={!canEditScenario}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Jalur BRT Koridor Barat & Park-and-Ride"
                className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px] disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Wilayah Percontohan
                </label>
                <select
                  disabled={!canEditScenario}
                  value={regionId}
                  onChange={(e) => {
                    setRegionId(e.target.value);
                    setTargetDistrict("ALL");
                  }}
                  className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
                >
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Zona / Kecamatan Target
                </label>
                <select
                  disabled={!canEditScenario}
                  value={targetDistrict}
                  onChange={(e) => setTargetDistrict(e.target.value)}
                  className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
                >
                  <option value="ALL">Seluruh Wilayah</option>
                  {activeRegion?.geojson.features.map((f) => (
                    <option key={f.properties.code} value={f.properties.code}>
                      {f.properties.name} ({f.properties.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#525252] mb-1">
                Jenis Intervensi Kebijakan
              </label>
              <select
                disabled={!canEditScenario}
                value={type}
                onChange={(e) => setType(e.target.value as ScenarioType)}
                className="w-full h-10 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px]"
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-[#525252] mb-1">
                Deskripsi & Asumsi Kebijakan
              </label>
              <textarea
                required
                rows={2}
                disabled={!canEditScenario}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan intervensi infrastruktur, regulasi, atau target layanan..."
                className="w-full p-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] focus:border-[#0b6e5b] focus:outline-none text-[13px] disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#e0e0e0]">
              <ParamSlider
                label="Intensitas Program (%)"
                value={intensityPct}
                min={10}
                max={100}
                disabled={!canEditScenario}
                onChange={setIntensityPct}
              />
              <ParamSlider
                label="Sabuk Hijau / RTH (%)"
                value={greenBufferPct}
                min={0}
                max={60}
                disabled={!canEditScenario}
                onChange={setGreenBufferPct}
              />
              <ParamSlider
                label="Alih Moda Transit (%)"
                value={transitShiftPct}
                min={0}
                max={70}
                disabled={!canEditScenario}
                onChange={setTransitShiftPct}
              />
              <ParamSlider
                label="Energi Terbarukan (%)"
                value={renewableSharePct}
                min={0}
                max={90}
                disabled={!canEditScenario}
                onChange={setRenewableSharePct}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Anggaran (Triliun Rp)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  max={100}
                  disabled={!canEditScenario}
                  value={budgetTrillionIdr}
                  onChange={(e) => setBudgetTrillionIdr(Number(e.target.value))}
                  className="w-full h-9 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Tahun Mulai Implementasi
                </label>
                <input
                  type="number"
                  min={2026}
                  max={2040}
                  disabled={!canEditScenario}
                  value={implementationYear}
                  onChange={(e) => setImplementationYear(Number(e.target.value))}
                  className="w-full h-9 px-3 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech text-[13px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!canEditScenario || submitting}
              className="w-full h-10 bg-[#0b6e5b] hover:bg-[#085445] disabled:bg-[#c6c6c6] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? "Menyimpan..." : "Simpan Skenario Kebijakan"}</span>
            </button>
          </form>
        </section>

        {/* Right: Saved Scenarios & UC-03 Runner */}
        <section className="lg:col-span-7 bg-white border border-[#e0e0e0] p-5">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#e0e0e0]">
            <h2 className="text-[15px] font-semibold text-[#161616]">
              Daftar Skenario & Eksekusi Simulasi (UC-03)
            </h2>
            <span className="font-mono-tech text-[12px] text-[#525252]">
              {scenarios.length} skenario tersimpan
            </span>
          </div>

          {loading ? (
            <div className="text-[13px] text-[#525252] font-mono-tech">
              Memuat skenario...
            </div>
          ) : (
            <div className="space-y-3">
              {scenarios.map((s) => {
                const latestRun = s.runs[0];
                const isRunning = runningId === s.id;
                return (
                  <div
                    key={s.id}
                    className="border border-[#e0e0e0] p-4 bg-[#fafafa] hover:bg-white transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-xl">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech text-[11px] font-semibold px-1.5 py-0.5 bg-[#161616] text-white">
                            {s.code}
                          </span>
                          <span className="text-[11px] font-mono-tech px-1.5 py-0.5 bg-[#ebf5f2] text-[#0b6e5b]">
                            {TYPE_LABELS[s.type]}
                          </span>
                          <span className="text-[11px] text-[#525252]">
                            {s.region.name}
                          </span>
                        </div>
                        <h3 className="text-[15px] font-semibold text-[#161616]">
                          {s.name}
                        </h3>
                        <p className="text-[12px] text-[#525252]">{s.description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canRunSimulation || isRunning}
                          onClick={() => handleRunSimulation(s.id)}
                          className="h-9 px-3.5 bg-[#0b6e5b] hover:bg-[#085445] disabled:bg-[#c6c6c6] text-white text-[12px] font-medium inline-flex items-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>
                            {isRunning ? "Menjalankan..." : `Jalankan (${horizonYear})`}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-[#e0e0e0] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[#525252]">
                      <span>
                        Target: {s.parameters.targetDistrict} | Intensitas:{" "}
                        {s.parameters.intensityPct}% | Anggaran: Rp{" "}
                        {s.parameters.budgetTrillionIdr}T
                      </span>
                      {latestRun ? (
                        <Link
                          href={`/hasil?run=${latestRun.id}`}
                          className="text-[#0b6e5b] hover:underline font-medium"
                        >
                          Eksekusi terakhir: {latestRun.runCode} (Skor{" "}
                          {latestRun.results[0]?.livabilityScore ?? "—"}/100) →
                        </Link>
                      ) : (
                        <span className="text-[#6f6f6f]">Belum pernah dijalankan</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ParamSlider({
  label,
  value,
  min,
  max,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  disabled: boolean;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="flex justify-between text-[12px] mb-1">
        <span className="text-[#525252]">{label}</span>
        <span className="font-mono-tech font-semibold text-[#161616]">{value}%</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#0b6e5b]"
      />
    </div>
  );
}
