import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createModelSchema } from "@/lib/validators";

export async function GET() {
  try {
    const models = await prisma.modelVersion.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { runs: true } },
      },
    });
    return NextResponse.json({
      models: models.map((m) => ({
        ...m,
        parameters: JSON.parse(m.parameters),
      })),
    });
  } catch (error) {
    console.error("GET /api/admin/models error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar model" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createModelSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validasi versi model gagal",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (parsed.data.isActive) {
      await prisma.modelVersion.updateMany({
        data: { isActive: false },
      });
    }

    const model = await prisma.modelVersion.create({
      data: {
        version: parsed.data.version,
        name: parsed.data.name,
        engineType: parsed.data.engineType,
        description: parsed.data.description,
        parameters: JSON.stringify(parsed.data.parameters),
        isActive: Boolean(parsed.data.isActive),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorName: "Admin Infrastruktur AI",
        action: "MODEL_REGISTERED",
        target: model.version,
        status: "success",
        detail: `Mendaftarkan model ${model.name} (aktif: ${model.isActive})`,
      },
    });

    return NextResponse.json({ model }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/models error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan versi model" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = String(body?.id ?? "");
    if (!id) {
      return NextResponse.json({ error: "ID model wajib diisi" }, { status: 400 });
    }

    await prisma.modelVersion.updateMany({ data: { isActive: false } });
    const updated = await prisma.modelVersion.update({
      where: { id },
      data: { isActive: true },
    });

    await prisma.auditLog.create({
      data: {
        actorName: "Admin Infrastruktur AI",
        action: "MODEL_ACTIVATED",
        target: updated.version,
        status: "success",
        detail: `Mengaktifkan versi model ${updated.version}`,
      },
    });

    return NextResponse.json({ model: updated });
  } catch (error) {
    console.error("PATCH /api/admin/models error:", error);
    return NextResponse.json(
      { error: "Gagal mengaktifkan model" },
      { status: 500 }
    );
  }
}
