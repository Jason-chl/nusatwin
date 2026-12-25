import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return NextResponse.json({ logs });
  } catch (error) {
    console.error("GET /api/admin/audit error:", error);
    return NextResponse.json(
      { error: "Gagal memuat catatan audit" },
      { status: 500 }
    );
  }
}
