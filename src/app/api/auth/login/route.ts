import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const password = String(body?.password ?? "");
    const portal = String(body?.portal ?? "user"); // "user" | "admin"

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        {
          error:
            portal === "admin"
              ? "Akun administrator tidak ditemukan di database."
              : "Akun belum terdaftar di database. Silakan daftar (Register) terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    if (!user.active) {
      return NextResponse.json(
        { error: "Akun dinonaktifkan oleh administrator." },
        { status: 403 }
      );
    }

    if (portal === "admin" && user.role !== "admin") {
      return NextResponse.json(
        { error: "Akses ditolak: Akun ini tidak memiliki hak Administrator." },
        { status: 403 }
      );
    }

    if (portal === "user" && user.role === "admin") {
      return NextResponse.json(
        {
          error:
            "Akun tidak diizinkan masuk melalui portal pengguna. Gunakan domain khusus admin.",
        },
        { status: 403 }
      );
    }

    if (!verifyPassword(password, user.passwordHash)) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          actorName: user.name,
          action: "LOGIN_FAILED",
          target: user.email,
          status: "failed",
          detail: `Kata sandi salah pada portal ${portal}`,
        },
      });
      return NextResponse.json(
        { error: "Kata sandi salah." },
        { status: 401 }
      );
    }

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        actorName: user.name,
        action: "USER_LOGIN",
        target: user.email,
        status: "success",
        detail: `Berhasil masuk sebagai ${user.role} melalui portal ${portal}`,
      },
    });

    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        unit: user.unit,
      },
    });

    response.cookies.set(
      "ndt_session",
      JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        unit: user.unit,
      }),
      {
        httpOnly: false,
        path: "/",
        maxAge: 60 * 60 * 24,
      }
    );

    return response;
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Gagal memproses autentikasi." },
      { status: 500 }
    );
  }
}
