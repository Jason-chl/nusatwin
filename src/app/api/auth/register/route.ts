import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";

const registerSchema = z.object({
  name: z.string().min(3, "Nama lengkap minimal 3 karakter").max(80),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter").max(100),
  role: z.enum(["planner", "leader"]).default("planner"),
  unit: z.string().min(2, "Nama instansi/unit minimal 2 karakter").max(80),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Data pendaftaran tidak valid.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar di database. Silakan langsung masuk." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        unit: parsed.data.unit.trim(),
        active: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        actorName: user.name,
        action: "USER_REGISTERED",
        target: user.email,
        status: "success",
        detail: `Pendaftaran akun baru (${user.role}) dari ${user.unit}`,
      },
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          unit: user.unit,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran." },
      { status: 500 }
    );
  }
}
