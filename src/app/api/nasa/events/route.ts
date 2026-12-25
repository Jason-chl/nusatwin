import { NextRequest, NextResponse } from "next/server";

interface EonetGeometry {
  date: string;
  type: string;
  coordinates: [number, number]; // [longitude, latitude]
}

interface EonetEvent {
  id: string;
  title: string;
  link?: string;
  categories?: Array<{ id: string; title: string }>;
  sources?: Array<{ id: string; url: string }>;
  geometry?: EonetGeometry[];
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * NASA EONET — peristiwa alam terbuka (kebakaran, banjir, badai, dll).
 * Endpoint publik, tidak memerlukan API key.
 * Query: ?lat=-7.005&lng=110.432&radius=250
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  const radius = Number(sp.get("radius") ?? 300);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json(
      { error: "Parameter lat dan lng wajib berupa angka" },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      "https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=100",
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) throw new Error(`EONET ${res.status}`);

    const data = (await res.json()) as { events?: EonetEvent[] };
    const events = (data.events ?? [])
      .map((e) => {
        const last = e.geometry?.[e.geometry.length - 1];
        if (!last?.coordinates) return null;
        const [lon, evLat] = last.coordinates;
        const km = distanceKm(lat, lng, evLat, lon);
        if (km > radius) return null;
        return {
          id: e.id,
          title: e.title,
          category: e.categories?.[0]?.title ?? "Lainnya",
          date: last.date,
          link: e.sources?.[0]?.url ?? e.link ?? null,
          lat: evLat,
          lng: lon,
          distanceKm: Math.round(km),
        };
      })
      .filter(Boolean)
      .sort((a, b) => (a!.distanceKm - b!.distanceKm))
      .slice(0, 25);

    return NextResponse.json({
      source: "NASA EONET v3",
      fetchedAt: new Date().toISOString(),
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET /api/nasa/events error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data EONET dari NASA", events: [] },
      { status: 502 }
    );
  }
}
