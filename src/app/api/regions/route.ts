import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const regions = await prisma.region.findMany({
      include: {
        layers: true,
        sensors: {
          orderBy: { recordedAt: "desc" },
          take: 30,
        },
      },
      orderBy: { code: "asc" },
    });

    const formatted = regions.map((r) => ({
      ...r,
      geojson: JSON.parse(r.geojson),
    }));

    return NextResponse.json({ regions: formatted });
  } catch (error) {
    console.error("GET /api/regions error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar wilayah" },
      { status: 500 }
    );
  }
}
