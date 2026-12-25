import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { cleanAndClassifySensor } from "@/lib/ingest/cleaner";
import { ingestSensorSchema } from "@/lib/validators";

export async function GET() {
  try {
    const readings = await prisma.sensorReading.findMany({
      include: {
        region: { select: { code: true, name: true } },
      },
      orderBy: { recordedAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ readings });
  } catch (error) {
    console.error("GET /api/ingest error:", error);
    return NextResponse.json(
      { error: "Gagal memuat pembacaan sensor" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = ingestSensorSchema.safeParse(body);

    if (!parsed.success) {
      await prisma.auditLog.create({
        data: {
          actorName: "API Ingest Eksternal",
          action: "INGEST_REJECTED",
          target: String(body?.sensorCode ?? "UNKNOWN"),
          status: "failed",
          detail: "Payload sensor gagal validasi skema Zod",
        },
      });
      return NextResponse.json(
        {
          error: "Payload data sensor tidak valid",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const region = await prisma.region.findUnique({
      where: { code: parsed.data.regionCode },
    });

    if (!region) {
      return NextResponse.json(
        { error: `Kode wilayah ${parsed.data.regionCode} tidak ditemukan` },
        { status: 404 }
      );
    }

    const cleaned = cleanAndClassifySensor(parsed.data.type, parsed.data.value);
    if (!cleaned.accepted) {
      await prisma.auditLog.create({
        data: {
          actorName: "API Ingest Eksternal",
          action: "INGEST_ANOMALY_REJECTED",
          target: parsed.data.sensorCode,
          status: "failed",
          detail: cleaned.reason ?? "Nilai sensor di luar batas wajar",
        },
      });
      return NextResponse.json(
        { error: cleaned.reason },
        { status: 422 }
      );
    }

    const reading = await prisma.sensorReading.create({
      data: {
        regionId: region.id,
        sensorCode: parsed.data.sensorCode,
        district: parsed.data.district,
        type: parsed.data.type,
        value: cleaned.cleanedValue,
        unit: parsed.data.unit,
        lat: parsed.data.lat,
        lng: parsed.data.lng,
        status: cleaned.status,
      },
      include: {
        region: { select: { code: true, name: true } },
      },
    });

    await prisma.region.update({
      where: { id: region.id },
      data: { updatedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        actorName: "API Ingest Eksternal",
        action: "SENSOR_INGESTED",
        target: parsed.data.sensorCode,
        status: "success",
        detail: `Data ${parsed.data.type} = ${cleaned.cleanedValue} ${parsed.data.unit} (${cleaned.status}) di ${parsed.data.district}`,
      },
    });

    return NextResponse.json({ reading }, { status: 201 });
  } catch (error) {
    console.error("POST /api/ingest error:", error);
    return NextResponse.json(
      { error: "Gagal memproses ingest data sensor" },
      { status: 500 }
    );
  }
}
