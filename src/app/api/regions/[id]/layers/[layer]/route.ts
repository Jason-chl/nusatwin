import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; layer: string }> }
) {
  try {
    const { id, layer } = await context.params;
    const region = await prisma.region.findUnique({
      where: { id },
      include: {
        layers: { where: { slug: layer } },
      },
    });

    if (!region || region.layers.length === 0) {
      return NextResponse.json(
        { error: "Wilayah atau lapisan peta tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      regionId: region.id,
      regionName: region.name,
      layer: region.layers[0],
      geojson: JSON.parse(region.geojson),
    });
  } catch (error) {
    console.error("GET /api/regions/[id]/layers/[layer] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat lapisan peta" },
      { status: 500 }
    );
  }
}
