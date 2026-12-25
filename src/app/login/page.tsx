"use client";

import React, { Suspense } from "react";
import { AuthSlidingPortal } from "@/components/AuthSlidingPortal";

export default function UserLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f4f4] flex items-center justify-center font-mono-tech text-[13px] text-[#525252]">
          Memuat portal masuk...
        </div>
      }
    >
      <AuthSlidingPortal initialMode="login" />
    </Suspense>
  );
}
