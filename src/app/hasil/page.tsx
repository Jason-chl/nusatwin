"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import { Download, Clock, FileText } from "lucide-react";
import { downloadSimulationPdf } from "@/lib/pdfReport";
import { useRole } from "@/components/RoleContext";
import type { DistrictImpact, YearlyPoint } from "@/types";

interface RunItem {
  id: string;
  runCode: string;
  status: string;
  horizonYear: number;
  dataSnapshotAt: string;
  finishedAt: string;
  model: { version: string; name: string };
  scenario: {
    code: string;
    name: string;
    type: string;
    region: { name: string; province: string };
  };
  results: Array<{
    congestionBaseline: number;
    congestionProjected: number;
    floodRiskBaseline: number;
    floodRiskProjected: number;
    emissionsBaseline: number;
    emissionsProjected: number;
    energyBaseline: number;
    energyProjected: number;
    builtLandBaseline: number;
    builtLandProjected: number;
    livabilityScore: number;
    summaryNote: string;
    districtBreakdown: DistrictImpact[];
    yearlyTrajectory: YearlyPoint[];
  }>;
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const initialRunId = searchParams.get("run");
  const { profile } = useRole();

  const [runs, setRuns] = useState<RunItem[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetch("/api/runs")
      .then((r) => r.json())
      .then((data) => {
        const list: RunItem[] = data.runs ?? [];
        setRuns(list);
        if (initialRunId && list.some((x) => x.id === initialRunId)) {
          setSelectedRunId(initialRunId);
        } else if (list.length > 0) {
          setSelectedRunId(list[0].id);
        }
      })
      .finally(() => setLoading(false));
  }, [initialRunId]);

  const run = runs.find((r) => r.id === selectedRunId) ?? runs[0];
  const res = run?.results[0];

  const handleDownloadPdf = async () => {
    if (!run || !res) return;
    setDownloading(true);
    try {
      await fetch(`/api/runs/${run.id}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ generatedBy: profile.actorName }),
      });

      downloadSimulationPdf({
        runCode: run.runCode,
        scenarioCode: run.scenario.code,
        scenarioName: run.scenario.name,
        scenarioType: run.scenario.type,
        regionName: run.scenario.region.name,
        province: run.scenario.region.province,
        modelVersion: run.model.version,
        horizonYear: run.horizonYear,
        dataSnapshotAt: run.dataSnapshotAt,
        generatedBy: profile.actorName,
        summaryNote: res.summaryNote,
        congestionBaseline: res.congestionBaseline,
        congestionProjected: res.congestionProjected,
        floodRiskBaseline: res.floodRiskBaseline,
        floodRiskProjected: res.floodRiskProjected,
        emissionsBaseline: res.emissionsBaseline,
        emissionsProjected: res.emissionsProjected,
        energyBaseline: res.energyBaseline,
        energyProjected: res.energyProjected,
        builtLandBaseline: res.builtLandBaseline,
        builtLandProjected: res.builtLandProjected,
        livabilityScore: res.livabilityScore,
        districtBreakdown: res.districtBreakdown,
      });
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-[13px] font-mono-tech text-[#525252]">
        Memuat hasil simulasi...
      </div>
    );
  }

  if (!run || !res) {
    return (
      <div className="p-6 text-[13px] text-[#525252]">
        Belum ada hasil simulasi. Jalankan skenario terlebih dahulu di menu Skenario & Simulasi.
      </div>
    );
  }

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-[#e0e0e0] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
            UC-04 & UC-05 / Prediksi Dampak & Pelaporan
          </div>
          <h1 className="text-[18px] font-semibold text-[#161616]">
            {run.scenario.name}
          </h1>
          <div className="flex flex-wrap items-center gap-3 mt-1 text-[12px] text-[#525252]">
            <span className="font-mono-tech text-[#0b6e5b] font-semibold">
              {run.runCode}
            </span>
            <span>{run.scenario.region.name}</span>
            <span className="inline-flex items-center gap-1 font-mono-tech">
              <Clock className="w-3.5 h-3.5" />
              Data diperbarui:{" "}
              {new Date(run.dataSnapshotAt).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih eksekusi simulasi"
            value={run.id}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="h-9 px-3 bg-[#f4f4f4] border-b-2 border-[#161616] text-[13px] font-medium"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.runCode} — {r.scenario.name} ({r.horizonYear})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="h-9 px-3.5 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[13px] font-medium inline-flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{downloading ? "Menyiapkan PDF..." : "Unduh Laporan PDF (UC-05)"}</span>
          </button>
        </div>
      </div>

      {/* Summary Banner */}
      <div className="bg-[#ebf5f2] border-l-4 border-[#0b6e5b] p-4 flex items-start gap-3">
        <FileText className="w-4 h-4 text-[#0b6e5b] mt-0.5 shrink-0" />
        <div className="text-[13px] text-[#161616]">
          <span className="font-semibold">Ringkasan Proyeksi ({run.horizonYear}): </span>
          {res.summaryNote}
        </div>
      </div>

      {/* 6 KPI Delta Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Indeks Kemacetan"
          before={res.congestionBaseline}
          after={res.congestionProjected}
          unit="idx"
          lowerIsBetter
        />
        <KpiCard
          label="Risiko Banjir"
          before={res.floodRiskBaseline}
          after={res.floodRiskProjected}
          unit="idx"
          lowerIsBetter
        />
        <KpiCard
          label="Emisi Karbon"
          before={res.emissionsBaseline}
          after={res.emissionsProjected}
          unit="kt CO₂"
          lowerIsBetter
        />
        <KpiCard
          label="Beban Energi"
          before={res.energyBaseline}
          after={res.energyProjected}
          unit="GWh"
          lowerIsBetter
        />
        <KpiCard
          label="Lahan Terbangun"
          before={res.builtLandBaseline}
          after={res.builtLandProjected}
          unit="%"
          lowerIsBetter
        />
        <div className="bg-white border border-[#e0e0e0] p-3.5">
          <div className="text-[11px] text-[#525252]">Skor Kelayakan Huni</div>
          <div className="text-[22px] font-semibold font-mono-tech text-[#0b6e5b] mt-1">
            {res.livabilityScore}
            <span className="text-[12px] text-[#6f6f6f] font-normal">/100</span>
          </div>
          <div className="text-[11px] font-mono-tech text-[#525252] mt-1">
            Model: {run.model.version}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#e0e0e0] p-4">
          <h2 className="text-[14px] font-semibold text-[#161616] mb-1">
            Trajektori Kemacetan: Baseline vs Proyeksi Kebijakan
          </h2>
          <p className="text-[12px] text-[#525252] mb-4">
            Perbandingan tren tanpa intervensi (BAU) terhadap skenario aktif.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={res.yearlyTrajectory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="baselineCongestion"
                  name="Baseline (Tanpa Kebijakan)"
                  stroke="#8d8d8d"
                  strokeDasharray="4 4"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="projectedCongestion"
                  name="Proyeksi Skenario"
                  stroke="#0b6e5b"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#e0e0e0] p-4">
          <h2 className="text-[14px] font-semibold text-[#161616] mb-1">
            Dampak Spasial per Kecamatan (Emisi & Risiko Banjir)
          </h2>
          <p className="text-[12px] text-[#525252] mb-4">
            Perubahan emisi karbon (kt CO₂/tahun) sebelum vs sesudah kebijakan.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={res.districtBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="code" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  dataKey="emissionsBefore"
                  name="Emisi Awal (kt)"
                  fill="#c6c6c6"
                />
                <Bar
                  dataKey="emissionsAfter"
                  name="Emisi Proyeksi (kt)"
                  fill="#0b6e5b"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* District Breakdown Table */}
      <div className="bg-white border border-[#e0e0e0]">
        <div className="px-4 py-3 border-b border-[#e0e0e0]">
          <h2 className="text-[14px] font-semibold text-[#161616]">
            Rincian Prediksi per Kecamatan / Zona
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#f4f4f4] border-b border-[#e0e0e0] text-[11px] font-mono-tech uppercase text-[#525252]">
              <tr>
                <th className="px-4 py-2.5">Zona</th>
                <th className="px-4 py-2.5">Kemacetan (Awal → Proyeksi)</th>
                <th className="px-4 py-2.5">Risiko Banjir (Awal → Proyeksi)</th>
                <th className="px-4 py-2.5">Emisi kt (Awal → Proyeksi)</th>
                <th className="px-4 py-2.5">Delta Kelayakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0] font-mono-tech text-[12px]">
              {res.districtBreakdown.map((d) => (
                <tr key={d.code} className="hover:bg-[#fafafa]">
                  <td className="px-4 py-2.5 font-sans font-medium text-[#161616]">
                    {d.name}{" "}
                    <span className="font-mono-tech text-[11px] text-[#6f6f6f]">
                      ({d.code})
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    {d.congestionBefore} → <strong>{d.congestionAfter}</strong>
                  </td>
                  <td className="px-4 py-2.5">
                    {d.floodBefore} → <strong>{d.floodAfter}</strong>
                  </td>
                  <td className="px-4 py-2.5">
                    {d.emissionsBefore} → <strong>{d.emissionsAfter}</strong>
                  </td>
                  <td
                    className={`px-4 py-2.5 font-semibold ${
                      d.livabilityDelta >= 0 ? "text-[#0b6e5b]" : "text-[#da1e28]"
                    }`}
                  >
                    {d.livabilityDelta >= 0 ? `+${d.livabilityDelta}` : d.livabilityDelta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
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
  const diff = Math.round((after - before) * 10) / 10;
  const improved = lowerIsBetter ? diff <= 0 : diff >= 0;
  return (
    <div className="bg-white border border-[#e0e0e0] p-3.5">
      <div className="text-[11px] text-[#525252]">{label}</div>
      <div className="text-[20px] font-semibold font-mono-tech text-[#161616] mt-1">
        {after}{" "}
        <span className="text-[11px] text-[#6f6f6f] font-normal">{unit}</span>
      </div>
      <div className="flex items-center justify-between text-[11px] font-mono-tech mt-1">
        <span className="text-[#6f6f6f]">Awal: {before}</span>
        <span className={improved ? "text-[#0b6e5b] font-semibold" : "text-[#da1e28] font-semibold"}>
          {diff > 0 ? `+${diff}` : diff}
        </span>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-[13px] font-mono-tech text-[#525252]">
          Memuat halaman hasil...
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
