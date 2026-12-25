import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const run = await prisma.simulationRun.findUnique({
      where: { id },
      include: {
        scenario: {
          include: {
            region: true,
            createdBy: { select: { name: true, role: true, unit: true } },
          },
        },
        model: true,
        results: true,
        reports: true,
      },
    });

    if (!run) {
      return NextResponse.json(
        { error: "Data simulasi tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      run: {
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
      },
    });
  } catch (error) {
    console.error("GET /api/runs/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail simulasi" },
      { status: 500 }
    );
  }
}
