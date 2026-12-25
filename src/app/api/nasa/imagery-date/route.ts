import { NextResponse } from "next/server";

/**
 * NASA GIBS WMTS menyediakan citra harian, tetapi tanggal terbaru belum
 * selalu tersedia. Route ini mencari tanggal terdekat yang benar-benar
 * punya tile, lalu dipakai peta sebagai basemap satelit.
 */
export async function GET() {
  const tileUrl = (date: string) =>
    `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${date}/GoogleMapsCompatible_Level9/9/266/413.jpg`;

  for (let daysAgo = 2; daysAgo <= 45; daysAgo++) {
    const date = new Date(Date.now() - daysAgo * 86400000)
      .toISOString()
      .slice(0, 10);
    try {
      const res = await fetch(tileUrl(date), {
        method: "HEAD",
        next: { revalidate: 21600 },
      });
      if (res.ok) {
        return NextResponse.json({
          date,
          layer: "MODIS_Terra_CorrectedReflectance_TrueColor",
          source: "NASA EOSDIS GIBS",
        });
      }
    } catch {
      // lanjut ke tanggal berikutnya
    }
  }

  return NextResponse.json({
    date: "2026-12-01",
    fallback: true,
    layer: "MODIS_Terra_CorrectedReflectance_TrueColor",
    source: "NASA EOSDIS GIBS",
  });
}
