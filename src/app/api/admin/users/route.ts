import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createUserSchema } from "@/lib/validators";

export async function GET() {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "asc" },
      include: {
        _count: { select: { scenarios: true } },
      },
    });
    return NextResponse.json({ users });
  } catch (error) {
    console.error("GET /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar pengguna" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pengguna tidak valid",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: parsed.data,
    });

    await prisma.auditLog.create({
      data: {
        actorName: "Admin Infrastruktur AI",
        action: "USER_CREATED",
        target: user.email,
        status: "success",
        detail: `Menambahkan pengguna ${user.name} dengan peran ${user.role}`,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan pengguna" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const id = String(body?.id ?? "");
    const role = body?.role;
    const active = body?.active;

    if (!id) {
      return NextResponse.json({ error: "ID pengguna wajib diisi" }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(role ? { role } : {}),
        ...(typeof active === "boolean" ? { active } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorName: "Admin Infrastruktur AI",
        action: "USER_UPDATED",
        target: updated.email,
        status: "success",
        detail: `Memperbarui peran/status ${updated.name} -> ${updated.role} (aktif: ${updated.active})`,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/admin/users error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui pengguna" },
      { status: 500 }
    );
  }
}
