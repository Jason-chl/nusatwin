import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createScenarioSchema } from "@/lib/validators";

export async function GET() {
  try {
    const scenarios = await prisma.scenario.findMany({
      include: {
        region: { select: { id: true, code: true, name: true } },
        createdBy: { select: { id: true, name: true, role: true } },
        runs: {
          orderBy: { startedAt: "desc" },
          include: {
            model: { select: { version: true, name: true } },
            results: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = scenarios.map((s) => ({
      ...s,
      parameters: JSON.parse(s.parameters),
    }));

    return NextResponse.json({ scenarios: formatted });
  } catch (error) {
    console.error("GET /api/scenarios error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar skenario" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createScenarioSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validasi parameter skenario gagal",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const planner =
      (await prisma.user.findFirst({ where: { role: "planner" } })) ??
      (await prisma.user.findFirst());

    if (!planner) {
      return NextResponse.json(
        { error: "Pengguna perencana tidak ditemukan" },
        { status: 400 }
      );
    }

    const count = await prisma.scenario.count();
    const code = `SCN-2045-${String(count + 1).padStart(2, "0")}`;

    const scenario = await prisma.scenario.create({
      data: {
        code,
        name: parsed.data.name,
        regionId: parsed.data.regionId,
        type: parsed.data.type,
        description: parsed.data.description,
        parameters: JSON.stringify(parsed.data.parameters),
        createdById: planner.id,
      },
      include: {
        region: { select: { id: true, code: true, name: true } },
        createdBy: { select: { id: true, name: true, role: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: planner.id,
        actorName: planner.name,
        action: "SCENARIO_CREATED",
        target: scenario.code,
        status: "success",
        detail: `Skenario baru "${scenario.name}" disimpan untuk ${scenario.region.name}`,
      },
    });

    return NextResponse.json(
      {
        scenario: {
          ...scenario,
          parameters: parsed.data.parameters,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/scenarios error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan skenario" },
      { status: 500 }
    );
  }
}
