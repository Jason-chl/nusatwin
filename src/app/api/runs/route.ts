import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const runs = await prisma.simulationRun.findMany({
      include: {
        scenario: {
          include: {
            region: { select: { id: true, code: true, name: true, province: true } },
          },
        },
        model: { select: { id: true, version: true, name: true } },
        results: true,
      },
      orderBy: { startedAt: "desc" },
    });

    const formatted = runs.map((run) => ({
      ...run,
      scenario: {
        ...run.scenario,
        parameters: JSON.parse(run.scenario.parameters),
      },
      results: run.results.map((res) => ({
        ...res,
        districtBreakdown: JSON.parse(res.districtBreakdown),
        yearlyTrajectory: JSON.parse(res.yearlyTrajectory),
      })),
    }));

    return NextResponse.json({ runs: formatted });
  } catch (error) {
    console.error("GET /api/runs error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar simulasi" },
      { status: 500 }
    );
  }
}
