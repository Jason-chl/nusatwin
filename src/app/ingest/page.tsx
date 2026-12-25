"use client";

import React, { useEffect, useState } from "react";
import { Radio, Send, CheckCircle2, AlertTriangle } from "lucide-react";

interface SensorReading {
  id: string;
  sensorCode: string;
  district: string;
  type: string;
  value: number;
  unit: string;
  lat: number;
  lng: number;
  status: string;
  recordedAt: string;
  region: { code: string; name: string };
}

export default function IngestPage() {
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [regionCode, setRegionCode] = useState("SMG-01");
  const [sensorCode, setSensorCode] = useState("IOT-SMG-FL02");
  const [district, setDistrict] = useState("Semarang Utara");
  const [type, setType] = useState<"traffic" | "flood" | "air_quality" | "energy">(
    "flood"
  );
  const [value, setValue] = useState("135");
  const [unit, setUnit] = useState("cm");
  const [lat, setLat] = useState("-6.952");
  const [lng, setLng] = useState("110.422");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(
    null
  );

  const loadReadings = async () => {
    const res = await fetch("/api/ingest").then((r) => r.json());
    setReadings(res.readings ?? []);
  };

  useEffect(() => {
    loadReadings();
  }, []);

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch("/api/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        regionCode,
        sensorCode,
        district,
        type,
        value: Number(value),
        unit,
        lat: Number(lat),
        lng: Number(lng),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", msg: data.error ?? "Ingest gagal." });
    } else {
      setFeedback({
        type: "ok",
        msg: `Data sensor ${data.reading.sensorCode} diterima & diklasifikasikan sebagai ${data.reading.status.toUpperCase()}.`,
      });
      await loadReadings();
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <div className="bg-white border border-[#e0e0e0] p-4">
        <div className="text-[11px] font-mono-tech uppercase tracking-wider text-[#6f6f6f]">
          UC-07 / Pembaruan Data Wilayah & Telemetri IoT
        </div>
        <h1 className="text-[18px] font-semibold text-[#161616]">
          Konsol Ingest Data Sensor & Sumber Eksternal
        </h1>
        <p className="text-[13px] text-[#525252] mt-1">
          Endpoint <code className="font-mono-tech bg-[#f4f4f4] px-1.5 py-0.5">POST /api/ingest</code> memvalidasi payload, membersihkan anomali, mengklasifikasikan status ambang batas, dan memperbarui stempel waktu wilayah.
        </p>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 border text-[13px] flex items-center gap-2 ${
            feedback.type === "ok"
              ? "bg-[#ebf5f2] border-[#0b6e5b] text-[#085445]"
              : "bg-[#fff1f1] border-[#da1e28] text-[#a2191f]"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{feedback.msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-4 bg-white border border-[#e0e0e0] p-5">
          <h2 className="text-[15px] font-semibold text-[#161616] pb-3 mb-4 border-b border-[#e0e0e0] flex items-center gap-2">
            <Radio className="w-4 h-4 text-[#0b6e5b]" />
            <span>Simulasi Kirim Data Sensor</span>
          </h2>

          <form onSubmit={handleIngest} className="space-y-3.5 text-[13px]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Kode Wilayah
                </label>
                <select
                  value={regionCode}
                  onChange={(e) => setRegionCode(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                >
                  <option value="SMG-01">SMG-01 (Semarang)</option>
                  <option value="IKN-01">IKN-01 (IKN)</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Kode Sensor
                </label>
                <input
                  type="text"
                  required
                  value={sensorCode}
                  onChange={(e) => setSensorCode(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] text-[#525252] mb-1">
                Kecamatan / Lokasi
              </label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Jenis
                </label>
                <select
                  value={type}
                  onChange={(e) =>
                    setType(
                      e.target.value as "traffic" | "flood" | "air_quality" | "energy"
                    )
                  }
                  className="w-full h-9 px-2 bg-[#f4f4f4] border-b-2 border-[#c6c6c6]"
                >
                  <option value="flood">flood</option>
                  <option value="traffic">traffic</option>
                  <option value="air_quality">air_quality</option>
                  <option value="energy">energy</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Nilai
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Satuan
                </label>
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Latitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#525252] mb-1">
                  Longitude
                </label>
                <input
                  type="number"
                  step="0.0001"
                  required
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full h-9 px-2.5 bg-[#f4f4f4] border-b-2 border-[#c6c6c6] font-mono-tech"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 bg-[#0b6e5b] hover:bg-[#085445] text-white font-medium inline-flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>Kirim ke API Ingest</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 bg-white border border-[#e0e0e0] overflow-x-auto">
          <div className="px-4 py-3 border-b border-[#e0e0e0] flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#161616]">
              Log Pembacaan Sensor Terbaru ({readings.length})
            </h2>
          </div>
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#f4f4f4] border-b border-[#e0e0e0] font-mono-tech uppercase text-[11px] text-[#525252]">
              <tr>
                <th className="px-4 py-2.5">Sensor</th>
                <th className="px-4 py-2.5">Wilayah & Lokasi</th>
                <th className="px-4 py-2.5">Jenis</th>
                <th className="px-4 py-2.5">Nilai</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e0e0e0] font-mono-tech">
              {readings.map((r) => (
                <tr key={r.id} className="hover:bg-[#fafafa]">
                  <td className="px-4 py-2 font-semibold text-[#161616]">
                    {r.sensorCode}
                  </td>
                  <td className="px-4 py-2 font-sans">
                    <span className="font-medium">{r.district}</span>{" "}
                    <span className="text-[#6f6f6f] text-[11px]">
                      ({r.region.code})
                    </span>
                  </td>
                  <td className="px-4 py-2">{r.type}</td>
                  <td className="px-4 py-2 font-semibold">
                    {r.value} {r.unit}
                  </td>
                  <td className="px-4 py-2">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] uppercase font-semibold ${
                        r.status === "critical"
                          ? "bg-[#da1e28] text-white"
                          : r.status === "warning"
                          ? "bg-[#b45309] text-white"
                          : "bg-[#ebf5f2] text-[#0b6e5b]"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-[#525252]">
                    {new Date(r.recordedAt).toLocaleString("id-ID", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
