"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Layers, MapPin, Radio, ArrowRight, Clock, Satellite, Flame, Thermometer, RefreshCw } from "lucide-react";
import { TwinMap, type SensorPoint, type EonetMarker, type BasemapMode } from "@/components/TwinMap";
import type { DistrictProperties, LayerSlug, RegionGeoJSON } from "@/types";

interface ClimateData {
  source: string;
  start: string;
  end: string;
  observations: number;
  temperatureC: number;
  rainfallMmPerDay: number;
}

interface RegionData {
  id: string;
  code: string;
  name: string;
  province: string;
  centerLat: number;
  centerLng: number;
  zoom: number;
  population: number;
  areaKm2: number;
  updatedAt: string;
  geojson: RegionGeoJSON;
  layers: Array<{
    id: string;
    slug: LayerSlug;
    name: string;
    unit: string;
    source: string;
    description: string;
    updatedAt: string;
  }>;
  sensors: SensorPoint[];
}

export default function MapOverviewPage() {
  const [regions, setRegions] = useState<RegionData[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string>("");
  const [activeLayer, setActiveLayer] = useState<LayerSlug>("traffic");
  const [showSensors, setShowSensors] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictProperties | null>(null);
  const [selectedSensor, setSelectedSensor] = useState<SensorPoint | null>(null);
  const [loading, setLoading] = useState(true);

  // NASA integrations (semua endpoint publik, tanpa API key)
  const [basemap, setBasemap] = useState<BasemapMode>("streets");
  const [showEonet, setShowEonet] = useState(false);
  const [eonetEvents, setEonetEvents] = useState<EonetMarker[]>([]);
  const [climate, setClimate] = useState<ClimateData | null>(null);
  const [imageryDate, setImageryDate] = useState<string | null>(null);
  const [nasaLoading, setNasaLoading] = useState(false);

  useEffect(() => {
    fetch("/api/nasa/imagery-date")
      .then((r) => r.json())
      .then((d) => setImageryDate(d.date ?? null))
      .catch(() => setImageryDate(null));
  }, []);

  useEffect(() => {
    fetch("/api/regions")
      .then((r) => r.json())
      .then((data) => {
        const list: RegionData[] = data.regions ?? [];
        setRegions(list);
        if (list.length > 0) {
          setSelectedRegionId(list[0].id);
          setSelectedDistrict(list[0].geojson.features[0]?.properties ?? null);
        }
      })
      .catch(() => setRegions([]))
      .finally(() => setLoading(false));
  }, []);

  const region = regions.find((r) => r.id === selectedRegionId) ?? regions[0];

  // NASA POWER — ringkasan iklim 7 hari untuk pusat wilayah
  useEffect(() => {
    if (!region) return;
    setNasaLoading(true);
    fetch(
      `/api/nasa/climate?lat=${region.centerLat}&lng=${region.centerLng}&days=7`
    )
      .then((r) => r.json())
      .then((d) => setClimate(d.temperatureC !== undefined ? d : null))
      .catch(() => setClimate(null))
      .finally(() => setNasaLoading(false));
  }, [region?.id]);

  // NASA EONET — peristiwa alam terbuka di sekitar wilayah
  useEffect(() => {
    if (!showEonet || !region) {
      setEonetEvents([]);
      return;
    }
    setNasaLoading(true);
    fetch(
      `/api/nasa/events?lat=${region.centerLat}&lng=${region.centerLng}&radius=350`
    )
      .then((r) => r.json())
      .then((d) => setEonetEvents(d.events ?? []))
      .catch(() => setEonetEvents([]))
      .finally(() => setNasaLoading(false));
  }, [showEonet, region?.id]);

  const handleRegionChange = (id: string) => {
    setSelectedRegionId(id);
    const next = regions.find((r) => r.id === id);
    setSelectedDistrict(next?.geojson.features[0]?.properties ?? null);
    setSelectedSensor(null);
  };

  if (loading) {
    return (
      <div className="p-6 text-[13px] text-[#525252] font-mono-tech">
        Memuat data spasial wilayah & lapisan GIS...
      </div>
    );
  }

  if (!region) {
    return (
      <div className="p-6 text-[14px] text-[#da1e28]">
        Data wilayah belum tersedia. Jalankan seed database terlebih dahulu.
      </div>
    );
  }

  const activeLayerMeta = region.layers.find((l) => l.slug === activeLayer);

  return (
    <div className="flex flex-col lg:grid lg:grid-cols-12 min-h-[calc(100vh-88px)]">
      {/* Left/Center Map Canvas (8 cols) */}
      <div className="lg:col-span-8 flex flex-col border-r border-[#e0e0e0] bg-white">
        {/* Top Workbench Bar */}
        <div className="px-4 py-3 border-b border-[#e0e0e0] bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
                UC-01 / Pemantauan Wilayah
              </div>
              <h1 className="text-[16px] font-semibold text-[#161616]">
                Peta Kondisi Wilayah & Lapisan Data
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih wilayah percontohan"
              value={region.id}
              onChange={(e) => handleRegionChange(e.target.value)}
              className="h-9 pl-3 pr-7 max-w-[300px] bg-[#f4f4f4] border-b-2 border-[#161616] text-[13px] font-medium text-[#161616] focus:outline-none focus:border-[#0b6e5b]"
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} — {r.province}
                </option>
              ))}
            </select>

            <Link
              href="/skenario"
              className="h-9 px-3.5 bg-[#0b6e5b] hover:bg-[#085445] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
            >
              <span>Buat Skenario</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Layer Switcher Strip */}
        <div className="px-4 py-2 bg-[#f4f4f4] border-b border-[#e0e0e0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono-tech text-[#525252] mr-1 inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              LAPISAN:
            </span>
            {region.layers.map((layer) => {
              const isActive = layer.slug === activeLayer;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayer(layer.slug)}
                  className={`px-2.5 py-1 text-[12px] border transition-colors ${
                    isActive
                      ? "bg-[#161616] text-white border-[#161616] font-medium"
                      : "bg-white text-[#525252] border-[#c6c6c6] hover:bg-[#e8e8e8]"
                  }`}
                >
                  {layer.name}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-[12px] text-[#161616] cursor-pointer">
            <input
              type="checkbox"
              checked={showSensors}
              onChange={(e) => setShowSensors(e.target.checked)}
              className="accent-[#0b6e5b]"
            />
            <Radio className="w-3.5 h-3.5 text-[#0b6e5b]" />
            <span>Sensor IoT ({region.sensors.length})</span>
          </label>
        </div>

        {/* NASA Earthdata control bar */}
        <div className="px-4 py-2 bg-[#fafafa] border-b border-[#e0e0e0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#6f6f6f] mr-1">
              NASA Earthdata:
            </span>
            <button
              type="button"
              onClick={() => setBasemap((b) => (b === "nasa" ? "streets" : "nasa"))}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border transition-colors ${
                basemap === "nasa"
                  ? "bg-[#161616] text-white border-[#161616]"
                  : "bg-white text-[#525252] border-[#c6c6c6] hover:bg-[#e8e8e8]"
              }`}
            >
              <Satellite className="w-3.5 h-3.5" />
              <span>{basemap === "nasa" ? "Citra MODIS: Aktif" : "Citra Satelit MODIS"}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEonet((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] border transition-colors ${
                showEonet
                  ? "bg-[#161616] text-white border-[#161616]"
                  : "bg-white text-[#525252] border-[#c6c6c6] hover:bg-[#e8e8e8]"
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>
                Peristiwa EONET
                {showEonet ? ` (${eonetEvents.length})` : ""}
              </span>
            </button>
            {nasaLoading && (
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#0b6e5b]" />
            )}
          </div>
          <span className="font-mono-tech text-[9px] text-[#8d8d8d] hidden sm:inline">
            GIBS • POWER • EONET — citra {imageryDate ?? "termuat..."}
          </span>
        </div>

        {/* MapLibre Canvas */}
        <div className="relative flex-1 min-h-[500px]">
          <TwinMap
            centerLat={region.centerLat}
            centerLng={region.centerLng}
            zoom={region.zoom}
            geojson={region.geojson}
            activeLayer={activeLayer}
            selectedDistrictCode={selectedDistrict?.code ?? null}
            sensors={region.sensors}
            showSensors={showSensors}
            basemap={basemap}
            imageryDate={imageryDate ?? undefined}
            showEonet={showEonet}
            eonetEvents={eonetEvents}
            onSelectDistrict={(d) => {
              setSelectedDistrict(d);
              setSelectedSensor(null);
            }}
            onSelectSensor={(s) => setSelectedSensor(s)}
          />

          {showEonet && (
            <div className="absolute top-3 left-3 w-[236px] bg-white/95 border border-[#c6c6c6] shadow-sm z-10">
              <div className="px-3 py-2 border-b border-[#e0e0e0] flex items-center justify-between">
                <span className="font-mono-tech text-[10px] font-semibold text-[#161616] uppercase tracking-wider">
                  NASA EONET
                </span>
                <span className="font-mono-tech text-[10px] text-[#6f6f6f]">
                  {eonetEvents.length} peristiwa
                </span>
              </div>
              {eonetEvents.length > 0 ? (
                <div className="divide-y divide-[#e0e0e0] max-h-[180px] overflow-y-auto">
                  {eonetEvents.slice(0, 5).map((event) => (
                    <div key={event.id} className="px-3 py-2">
                      <div className="text-[11px] font-medium text-[#161616] leading-snug">
                        {event.title}
                      </div>
                      <div className="font-mono-tech text-[9px] text-[#6f6f6f] mt-0.5">
                        {event.category} · {event.distanceKm} km dari pusat
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="px-3 py-3 text-[11px] text-[#6f6f6f]">
                  {nasaLoading ? "Memuat peristiwa..." : "Tidak ada peristiwa terbuka di radius 350 km."}
                </div>
              )}
            </div>
          )}

          {/* Compact Cartographic Legend Overlay */}
          <div className="absolute bottom-4 left-4 z-10 bg-white/95 border border-[#c6c6c6] px-3 py-2.5 text-[11px] w-[260px] max-w-[calc(100%-2rem)] shadow-sm">
            <div className="font-semibold text-[#161616]">
              {activeLayerMeta?.name ?? activeLayer}
            </div>
            <div className="font-mono-tech text-[10px] text-[#525252] mb-1.5">
              Satuan: {activeLayerMeta?.unit}
            </div>
            <div className="flex items-center gap-1 mb-1">
              <span className="h-2.5 flex-1 bg-[#d1fae5]" />
              <span className="h-2.5 flex-1 bg-[#fde68a]" />
              <span className="h-2.5 flex-1 bg-[#f59e0b]" />
              <span className="h-2.5 flex-1 bg-[#dc2626]" />
            </div>
            <div className="flex justify-between font-mono-tech text-[10px] text-[#525252]">
              <span>Rendah</span>
              <span>Sedang</span>
              <span>Tinggi</span>
            </div>
            <div className="mt-1.5 pt-1 border-t border-[#e0e0e0] text-[10px] text-[#6f6f6f]">
              Sumber: {basemap === "nasa" ? "NASA GIBS · MODIS Terra" : activeLayerMeta?.source}
            </div>
          </div>
        </div>
      </div>

      {/* Right Inspector Panel (4 cols) */}
      <aside className="lg:col-span-4 bg-white flex flex-col divide-y divide-[#e0e0e0]">
        {/* Region Summary */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono-tech text-[11px] text-[#0b6e5b] font-semibold">
              {region.code}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-[#525252]">
              <Clock className="w-3 h-3" />
              {new Date(region.updatedAt).toLocaleString("id-ID", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          </div>
          <h2 className="text-[15px] font-semibold text-[#161616]">
            {region.name}
          </h2>
          <p className="text-[12px] text-[#525252] mt-0.5">
            Koordinat pusat:{" "}
            <span className="font-mono-tech">
              {region.centerLat.toFixed(4)}, {region.centerLng.toFixed(4)}
            </span>
          </p>

          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="bg-[#f4f4f4] p-2.5 border border-[#e0e0e0]">
              <div className="text-[11px] text-[#525252]">Penduduk</div>
              <div className="text-[14px] font-semibold font-mono-tech mt-0.5">
                {region.population.toLocaleString("id-ID")}
              </div>
            </div>
            <div className="bg-[#f4f4f4] p-2.5 border border-[#e0e0e0]">
              <div className="text-[11px] text-[#525252]">Luas Wilayah</div>
              <div className="text-[14px] font-semibold font-mono-tech mt-0.5">
                {region.areaKm2} km²
              </div>
            </div>
            <div className="bg-[#f4f4f4] p-2.5 border border-[#e0e0e0]">
              <div className="text-[11px] text-[#525252]">Zona / Kec.</div>
              <div className="text-[14px] font-semibold font-mono-tech mt-0.5">
                {region.geojson.features.length} zona
              </div>
            </div>
          </div>
        </div>

        {/* NASA POWER climate snapshot */}
        <div className="p-4 bg-[#f4f7f6] border-l-4 border-[#0b6e5b]">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#0b6e5b]">
              <Thermometer className="w-3.5 h-3.5" />
              NASA POWER · Iklim 7 hari
            </span>
            <span className="font-mono-tech text-[9px] text-[#6f6f6f]">
              {climate?.observations ?? "–"} hari
            </span>
          </div>
          {climate ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[10px] text-[#525252]">Suhu rata-rata</div>
                  <div className="text-[18px] font-semibold font-mono-tech text-[#161616]">
                    {climate.temperatureC}°C
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#525252]">Curah hujan harian</div>
                  <div className="text-[18px] font-semibold font-mono-tech text-[#161616]">
                    {climate.rainfallMmPerDay} mm
                  </div>
                </div>
              </div>
              <div className="mt-2 font-mono-tech text-[9px] text-[#6f6f6f]">
                {climate.start} — {climate.end} · satelit NASA POWER
              </div>
            </>
          ) : (
            <div className="text-[11px] text-[#6f6f6f]">
              {nasaLoading ? "Memuat data satelit..." : "Data NASA POWER belum tersedia."}
            </div>
          )}
        </div>

        {/* Selected Sensor Alert if clicked */}
        {selectedSensor && (
          <div className="p-4 bg-[#ebf5f2] border-l-4 border-[#0b6e5b]">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-[11px] font-semibold text-[#0b6e5b]">
                TELEMETRI SENSOR: {selectedSensor.sensorCode}
              </span>
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono-tech uppercase font-semibold ${
                  selectedSensor.status === "critical"
                    ? "bg-[#da1e28] text-white"
                    : selectedSensor.status === "warning"
                    ? "bg-[#b45309] text-white"
                    : "bg-[#0b6e5b] text-white"
                }`}
              >
                {selectedSensor.status}
              </span>
            </div>
            <div className="mt-1.5 text-[13px] font-medium text-[#161616]">
              {selectedSensor.district} — Jenis: {selectedSensor.type}
            </div>
            <div className="mt-1 text-[20px] font-semibold font-mono-tech text-[#161616]">
              {selectedSensor.value} {selectedSensor.unit}
            </div>
          </div>
        )}

        {/* Selected District Telemetry */}
        <div className="p-4 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f] mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>Inspektor Zona / Kecamatan</span>
          </div>

          {selectedDistrict ? (
            <div>
              <div className="flex items-baseline justify-between mb-3">
                <h3 className="text-[15px] font-semibold text-[#161616]">
                  {selectedDistrict.name}
                </h3>
                <span className="font-mono-tech text-[11px] px-1.5 py-0.5 bg-[#f4f4f4] border border-[#e0e0e0]">
                  {selectedDistrict.code}
                </span>
              </div>

              <div className="space-y-2.5 text-[13px]">
                <MetricBar
                  label="Indeks Kemacetan"
                  value={selectedDistrict.trafficIndex}
                  unit="/100"
                  dangerThreshold={75}
                />
                <MetricBar
                  label="Risiko Banjir & Rob"
                  value={selectedDistrict.floodRisk}
                  unit="/100"
                  dangerThreshold={65}
                />
                <MetricBar
                  label="Lahan Terbangun"
                  value={selectedDistrict.builtLandPct}
                  unit="%"
                  dangerThreshold={80}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[#e0e0e0] text-[12px]">
                <div>
                  <div className="text-[#525252]">Kepadatan</div>
                  <div className="font-mono-tech font-semibold text-[#161616]">
                    {selectedDistrict.densityPerKm2.toLocaleString("id-ID")} jiwa/km²
                  </div>
                </div>
                <div>
                  <div className="text-[#525252]">Tutupan Hijau</div>
                  <div className="font-mono-tech font-semibold text-[#0b6e5b]">
                    {selectedDistrict.greenCoverPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[#525252]">Emisi Karbon</div>
                  <div className="font-mono-tech font-semibold text-[#161616]">
                    {selectedDistrict.emissionsKt} kt/thn
                  </div>
                </div>
                <div>
                  <div className="text-[#525252]">Beban Energi</div>
                  <div className="font-mono-tech font-semibold text-[#161616]">
                    {selectedDistrict.energyGwh} GWh/thn
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[#525252]">
              Klik poligon kecamatan pada peta untuk memeriksa indikator wilayah.
            </p>
          )}

          {/* Quick District List */}
          <div className="mt-5 pt-4 border-t border-[#e0e0e0]">
            <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f] mb-2">
              Daftar Zona ({region.geojson.features.length})
            </div>
            <div className="divide-y divide-[#e0e0e0] border border-[#e0e0e0]">
              {region.geojson.features.map((f) => {
                const active = f.properties.code === selectedDistrict?.code;
                return (
                  <button
                    key={f.properties.code}
                    type="button"
                    onClick={() => setSelectedDistrict(f.properties)}
                    className={`w-full px-3 py-2 text-left text-[12px] flex items-center justify-between transition-colors ${
                      active ? "bg-[#ebf5f2] font-medium" : "bg-white hover:bg-[#f4f4f4]"
                    }`}
                  >
                    <span>{f.properties.name}</span>
                    <span className="font-mono-tech text-[11px] text-[#525252]">
                      Macet {f.properties.trafficIndex} · Banjir {f.properties.floodRisk}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

function MetricBar({
  label,
  value,
  unit,
  dangerThreshold,
}: {
  label: string;
  value: number;
  unit: string;
  dangerThreshold: number;
}) {
  const isDanger = value >= dangerThreshold;
  return (
    <div>
      <div className="flex justify-between text-[12px] mb-1">
        <span className="text-[#525252]">{label}</span>
        <span
          className={`font-mono-tech font-semibold ${
            isDanger ? "text-[#da1e28]" : "text-[#161616]"
          }`}
        >
          {value}
          {unit}
        </span>
      </div>
      <div className="h-1.5 w-full bg-[#e0e0e0]">
        <div
          className={`h-full ${isDanger ? "bg-[#da1e28]" : "bg-[#0b6e5b]"}`}
          style={{ width: `${Math.min(100, Math.max(4, value))}%` }}
        />
      </div>
    </div>
  );
}
