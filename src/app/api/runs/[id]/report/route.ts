import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const generatedBy =
      typeof body.generatedBy === "string" && body.generatedBy.length > 0
        ? body.generatedBy
        : "Perencana Kebijakan";

    const run = await prisma.simulationRun.findUnique({
      where: { id },
      include: { scenario: { include: { region: true } }, results: true },
    });

    if (!run) {
      return NextResponse.json(
        { error: "Simulasi tidak ditemukan" },
        { status: 404 }
      );
    }

    const report = await prisma.report.create({
      data: {
        runId: run.id,
        title: `Laporan Prediksi Dampak — ${run.scenario.name} (${run.runCode})`,
        format: "pdf",
        generatedBy,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorName: generatedBy,
        action: "REPORT_GENERATED",
        target: run.runCode,
        status: "success",
        detail: `Mengunduh laporan PDF untuk skenario ${run.scenario.code}`,
      },
    });

    return NextResponse.json({ report });
  } catch (error) {
    console.error("POST /api/runs/[id]/report error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat pembuatan laporan" },
      { status: 500 }
    );
  }
}
