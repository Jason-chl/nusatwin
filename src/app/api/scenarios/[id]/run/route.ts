import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { runPolicySimulation } from "@/lib/simulation/engine";
import { runSimulationSchema } from "@/lib/validators";
import type { RegionGeoJSON, ScenarioParameters, ScenarioType } from "@/types";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = runSimulationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Parameter eksekusi simulasi tidak valid" },
        { status: 400 }
      );
    }

    const scenario = await prisma.scenario.findUnique({
      where: { id },
      include: { region: true, createdBy: true },
    });

    if (!scenario) {
      return NextResponse.json(
        { error: "Skenario tidak ditemukan" },
        { status: 404 }
      );
    }

    const model = parsed.data.modelId
      ? await prisma.modelVersion.findUnique({ where: { id: parsed.data.modelId } })
      : await prisma.modelVersion.findFirst({ where: { isActive: true } });

    if (!model) {
      return NextResponse.json(
        { error: "Model simulasi aktif tidak ditemukan" },
        { status: 400 }
      );
    }

    const runCount = await prisma.simulationRun.count();
    const runCode = `RUN-${String(runCount + 1).padStart(3, "0")}`;

    const startedAt = new Date();
    const run = await prisma.simulationRun.create({
      data: {
        runCode,
        scenarioId: scenario.id,
        modelId: model.id,
        status: "running",
        horizonYear: parsed.data.horizonYear,
        dataSnapshotAt: scenario.region.updatedAt,
        startedAt,
      },
    });

    const parameters = JSON.parse(scenario.parameters) as ScenarioParameters;
    const geojson = JSON.parse(scenario.region.geojson) as RegionGeoJSON;

    const output = runPolicySimulation({
      scenarioType: scenario.type as ScenarioType,
      parameters,
      geojson,
      horizonYear: parsed.data.horizonYear,
      modelWeightsJson: model.parameters,
    });

    const result = await prisma.simulationResult.create({
      data: {
        runId: run.id,
        congestionBaseline: output.congestionBaseline,
        congestionProjected: output.congestionProjected,
        floodRiskBaseline: output.floodRiskBaseline,
        floodRiskProjected: output.floodRiskProjected,
        emissionsBaseline: output.emissionsBaseline,
        emissionsProjected: output.emissionsProjected,
        energyBaseline: output.energyBaseline,
        energyProjected: output.energyProjected,
        builtLandBaseline: output.builtLandBaseline,
        builtLandProjected: output.builtLandProjected,
        livabilityScore: output.livabilityScore,
        summaryNote: output.summaryNote,
        districtBreakdown: JSON.stringify(output.districtBreakdown),
        yearlyTrajectory: JSON.stringify(output.yearlyTrajectory),
      },
    });

    const completedRun = await prisma.simulationRun.update({
      where: { id: run.id },
      data: {
        status: "completed",
        finishedAt: new Date(),
      },
      include: {
        scenario: { include: { region: true } },
        model: true,
        results: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: scenario.createdById,
        actorName: scenario.createdBy.name,
        action: "SIMULATION_COMPLETED",
        target: runCode,
        status: "success",
        detail: `Simulasi what-if "${scenario.name}" (horizon ${parsed.data.horizonYear}) selesai dengan skor kelayakan ${result.livabilityScore}/100.`,
      },
    });

    return NextResponse.json({ run: completedRun }, { status: 201 });
  } catch (error) {
    console.error("POST /api/scenarios/[id]/run error:", error);
    return NextResponse.json(
      { error: "Gagal menjalankan simulasi what-if" },
      { status: 500 }
    );
  }
}
