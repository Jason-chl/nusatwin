import { NextRequest, NextResponse } from "next/server";

/**
 * NASA POWER — data meteorologi berbasis satelit (temperatur & curah hujan).
 * Endpoint publik, tidak memerlukan API key.
 * Query: ?lat=-7.005&lng=110.432&days=7
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  const days = Math.min(30, Math.max(1, Number(sp.get("days") ?? 7)));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "Parameter lat dan lng wajib berupa angka" },
      { status: 400 }
    );
  }

  const fmt = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const end = new Date(Date.now() - 3 * 86400000); // POWER biasanya tertunda ~2-3 hari
  const start = new Date(end.getTime() - (days - 1) * 86400000);

  const url = new URL("https://power.larc.nasa.gov/api/temporal/daily/point");
  url.searchParams.set("parameters", "T2M,PRECTOTCORR");
  url.searchParams.set("community", "RE");
  url.searchParams.set("longitude", String(lng));
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("start", fmt(start));
  url.searchParams.set("end", fmt(end));
  url.searchParams.set("format", "JSON");

  try {
    const res = await fetch(url.toString(), { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error(`POWER ${res.status}`);

    const json = (await res.json()) as {
      properties?: {
        parameter?: {
          T2M?: Record<string, number>;
          PRECTOTCORR?: Record<string, number>;
        };
      };
    };

    const temp = json.properties?.parameter?.T2M ?? {};
    const rain = json.properties?.parameter?.PRECTOTCORR ?? {};
    const keys = Object.keys(temp).filter((k) => temp[k] > -900);
    if (keys.length === 0) throw new Error("Data POWER kosong");

    const avg = (obj: Record<string, number>) =>
      Math.round((keys.reduce((s, k) => s + (obj[k] ?? 0), 0) / keys.length) * 10) / 10;

    return NextResponse.json({
      source: "NASA POWER daily point",
      start: fmt(start),
      end: fmt(end),
      observations: keys.length,
      temperatureC: avg(temp),
      rainfallMmPerDay: avg(rain),
    });
  } catch (error) {
    console.error("GET /api/nasa/climate error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data NASA POWER" },
      { status: 502 }
    );
  }
}
