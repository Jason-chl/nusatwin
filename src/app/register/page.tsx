"use client";

import React, { Suspense } from "react";
import { AuthSlidingPortal } from "@/components/AuthSlidingPortal";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f4f4] flex items-center justify-center font-mono-tech text-[13px] text-[#525252]">
          Memuat portal registrasi...
        </div>
      }
    >
      <AuthSlidingPortal initialMode="register" />
    </Suspense>
  );
}
