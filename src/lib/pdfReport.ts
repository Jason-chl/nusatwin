import { jsPDF } from "jspdf";
import type { DistrictImpact } from "@/types";

export interface ReportPayload {
  runCode: string;
  scenarioCode: string;
  scenarioName: string;
  scenarioType: string;
  regionName: string;
  province: string;
  modelVersion: string;
  horizonYear: number;
  dataSnapshotAt: string;
  generatedBy: string;
  summaryNote: string;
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
  districtBreakdown: DistrictImpact[];
}

export function downloadSimulationPdf(data: ReportPayload) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const margin = 16;
  let y = 18;

  // Header band
  doc.setFillColor(22, 22, 22);
  doc.rect(0, 0, 210, 26, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("NUSANTARA DIGITAL TWIN 2045", margin, 11);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(
    `LAPORAN PREDIKSI DAMPAK KEBIJAKAN  |  ${data.runCode}  |  ${data.scenarioCode}`,
    margin,
    18
  );

  y = 35;
  doc.setTextColor(22, 22, 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  const titleLines = doc.splitTextToSize(data.scenarioName, 178);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6 + 3;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(82, 82, 82);
  doc.text(
    `Wilayah: ${data.regionName}, ${data.province}   |   Horizon: ${data.horizonYear}   |   Model: ${data.modelVersion}`,
    margin,
    y
  );
  y += 5;
  doc.text(
    `Pembaruan Data: ${new Date(data.dataSnapshotAt).toLocaleString("id-ID")}   |   Penyusun: ${data.generatedBy}`,
    margin,
    y
  );
  y += 8;

  // Summary box
  doc.setDrawColor(224, 224, 224);
  doc.setFillColor(244, 244, 244);
  doc.rect(margin, y, 178, 20, "FD");
  doc.setTextColor(22, 22, 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("RINGKASAN PROYEKSI", margin + 4, y + 6);
  doc.setFont("helvetica", "normal");
  const summaryLines = doc.splitTextToSize(data.summaryNote, 170);
  doc.text(summaryLines, margin + 4, y + 11);
  y += 26;

  // KPI Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("1. Perbandingan Indikator Utama (Baseline vs Proyeksi)", margin, y);
  y += 5;

  const rows = [
    ["Indeks Kemacetan (0-100)", `${data.congestionBaseline}`, `${data.congestionProjected}`],
    ["Risiko Banjir (0-100)", `${data.floodRiskBaseline}`, `${data.floodRiskProjected}`],
    ["Emisi Karbon (kt CO2/thn)", `${data.emissionsBaseline}`, `${data.emissionsProjected}`],
    ["Konsumsi Energi (GWh/thn)", `${data.energyBaseline}`, `${data.energyProjected}`],
    ["Lahan Terbangun (%)", `${data.builtLandBaseline}%`, `${data.builtLandProjected}%`],
    ["Skor Kelayakan Huni (0-100)", "—", `${data.livabilityScore}`],
  ];

  doc.setFillColor(11, 110, 91);
  doc.rect(margin, y, 178, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text("Indikator", margin + 3, y + 5);
  doc.text("Baseline", margin + 105, y + 5);
  doc.text(`Proyeksi ${data.horizonYear}`, margin + 142, y + 5);
  y += 7;

  doc.setTextColor(22, 22, 22);
  doc.setFont("helvetica", "normal");
  rows.forEach((r, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 248);
      doc.rect(margin, y, 178, 7, "F");
    }
    doc.text(r[0], margin + 3, y + 5);
    doc.text(r[1], margin + 105, y + 5);
    doc.text(r[2], margin + 142, y + 5);
    y += 7;
  });

  y += 8;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("2. Dampak Spasial per Kecamatan / Zona", margin, y);
  y += 5;

  doc.setFillColor(22, 22, 22);
  doc.rect(margin, y, 178, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text("Kecamatan / Zona", margin + 3, y + 5);
  doc.text("Kemacetan", margin + 75, y + 5);
  doc.text("Risiko Banjir", margin + 108, y + 5);
  doc.text("Emisi (kt)", margin + 142, y + 5);
  y += 7;

  doc.setTextColor(22, 22, 22);
  doc.setFont("helvetica", "normal");
  data.districtBreakdown.forEach((d, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 248, 248);
      doc.rect(margin, y, 178, 7, "F");
    }
    doc.text(`${d.name} (${d.code})`, margin + 3, y + 5);
    doc.text(`${d.congestionBefore} -> ${d.congestionAfter}`, margin + 75, y + 5);
    doc.text(`${d.floodBefore} -> ${d.floodAfter}`, margin + 108, y + 5);
    doc.text(`${d.emissionsBefore} -> ${d.emissionsAfter}`, margin + 142, y + 5);
    y += 7;
  });

  y += 10;
  doc.setFontSize(8);
  doc.setTextColor(111, 111, 111);
  doc.text(
    "Keterbatasan MVP: Hasil simulasi berasal dari model aturan & regresi dengan data percontohan dan belum layak menjadi dasar keputusan kebijakan final.",
    margin,
    y,
    { maxWidth: 178 }
  );

  doc.save(`Laporan-${data.runCode}-${data.scenarioCode}.pdf`);
}
