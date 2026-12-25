import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const runsParam = searchParams.get("runs") ?? "";
    const ids = runsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const runs = await prisma.simulationRun.findMany({
      where: ids.length > 0 ? { id: { in: ids } } : undefined,
      include: {
        scenario: {
          include: {
            region: { select: { id: true, code: true, name: true } },
          },
        },
        model: { select: { version: true, name: true } },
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
    console.error("GET /api/compare error:", error);
    return NextResponse.json(
      { error: "Gagal membandingkan skenario" },
      { status: 500 }
    );
  }
}
