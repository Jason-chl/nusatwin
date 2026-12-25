"use client";

import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface CompareRun {
  id: string;
  runCode: string;
  horizonYear: number;
  scenario: {
    code: string;
    name: string;
    type: string;
    region: { name: string };
  };
  results: Array<{
    congestionProjected: number;
    floodRiskProjected: number;
    emissionsProjected: number;
    energyProjected: number;
    builtLandProjected: number;
    livabilityScore: number;
  }>;
}

export default function ComparePage() {
  const [runs, setRuns] = useState<CompareRun[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/compare")
      .then((r) => r.json())
      .then((data) => {
        const list: CompareRun[] = data.runs ?? [];
        setRuns(list);
        setSelectedIds(list.slice(0, 3).map((r) => r.id));
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleRun = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 4
        ? [...prev.slice(1), id]
        : [...prev, id]
    );
  };

  const compared = runs.filter((r) => selectedIds.includes(r.id) && r.results[0]);

  const chartData = [
    {
      metric: "Kemacetan",
      ...Object.fromEntries(
        compared.map((r) => [r.runCode, r.results[0].congestionProjected])
      ),
    },
    {
      metric: "Risiko Banjir",
      ...Object.fromEntries(
        compared.map((r) => [r.runCode, r.results[0].floodRiskProjected])
      ),
    },
    {
      metric: "Lahan Terbangun %",
      ...Object.fromEntries(
        compared.map((r) => [r.runCode, r.results[0].builtLandProjected])
      ),
    },
    {
      metric: "Kelayakan Huni",
      ...Object.fromEntries(
        compared.map((r) => [r.runCode, r.results[0].livabilityScore])
      ),
    },
  ];

  const BAR_COLORS = ["#0b6e5b", "#161616", "#b45309", "#0f62fe"];

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div className="bg-white border border-[#e0e0e0] p-4">
        <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
          UC-06 / Evaluasi Komparatif
        </div>
        <h1 className="text-[18px] font-semibold text-[#161616]">
          Bandingkan Skenario Kebijakan
        </h1>
        <p className="text-[13px] text-[#525252] mt-1">
          Pilih hingga 4 hasil simulasi untuk membandingkan proyeksi kemacetan, risiko banjir, emisi, dan kelayakan huni secara berdampingan.
        </p>
      </div>

      {loading ? (
        <div className="text-[13px] font-mono-tech text-[#525252]">
          Memuat data perbandingan...
        </div>
      ) : (
        <>
          {/* Selector */}
          <div className="bg-white border border-[#e0e0e0] p-4">
            <div className="text-[12px] font-semibold text-[#161616] mb-2">
              Pilih Hasil Simulasi ({selectedIds.length} dipilih):
            </div>
            <div className="flex flex-wrap gap-2">
              {runs.map((r) => {
                const active = selectedIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRun(r.id)}
                    className={`px-3 py-2 text-left border text-[12px] transition-colors ${
                      active
                        ? "bg-[#ebf5f2] border-[#0b6e5b] text-[#161616]"
                        : "bg-[#fafafa] border-[#c6c6c6] text-[#525252] hover:bg-[#f4f4f4]"
                    }`}
                  >
                    <div className="font-mono-tech font-semibold">
                      {r.runCode} · {r.scenario.code}
                    </div>
                    <div className="text-[11px] truncate max-w-[220px]">
                      {r.scenario.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart */}
          {compared.length > 0 && (
            <div className="bg-white border border-[#e0e0e0] p-4">
              <h2 className="text-[14px] font-semibold text-[#161616] mb-4">
                Grafik Perbandingan Indikator Utama (Skala 0–100)
              </h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                    <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {compared.map((r, idx) => (
                      <Bar
                        key={r.id}
                        dataKey={r.runCode}
                        name={`${r.runCode} (${r.scenario.code})`}
                        fill={BAR_COLORS[idx % BAR_COLORS.length]}
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Side-by-side Table */}
          <div className="bg-white border border-[#e0e0e0] overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f4f4f4] border-b border-[#e0e0e0] text-[11px] font-mono-tech uppercase text-[#525252]">
                <tr>
                  <th className="px-4 py-2.5">Eksekusi</th>
                  <th className="px-4 py-2.5">Skenario & Wilayah</th>
                  <th className="px-4 py-2.5">Horizon</th>
                  <th className="px-4 py-2.5">Kemacetan</th>
                  <th className="px-4 py-2.5">Risiko Banjir</th>
                  <th className="px-4 py-2.5">Emisi (kt CO₂)</th>
                  <th className="px-4 py-2.5">Energi (GWh)</th>
                  <th className="px-4 py-2.5">Kelayakan Huni</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e0e0e0] font-mono-tech text-[12px]">
                {compared.map((r) => {
                  const res = r.results[0];
                  return (
                    <tr key={r.id} className="hover:bg-[#fafafa]">
                      <td className="px-4 py-2.5 font-semibold text-[#0b6e5b]">
                        {r.runCode}
                      </td>
                      <td className="px-4 py-2.5 font-sans">
                        <div className="font-medium text-[#161616]">
                          {r.scenario.name}
                        </div>
                        <div className="text-[11px] text-[#525252]">
                          {r.scenario.region.name}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">{r.horizonYear}</td>
                      <td className="px-4 py-2.5">{res.congestionProjected}</td>
                      <td className="px-4 py-2.5">{res.floodRiskProjected}</td>
                      <td className="px-4 py-2.5">{res.emissionsProjected}</td>
                      <td className="px-4 py-2.5">{res.energyProjected}</td>
                      <td className="px-4 py-2.5 font-semibold text-[#0b6e5b]">
                        {res.livabilityScore}/100
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
