import React, { Suspense } from "react";
import { AuthStudioExperience } from "@/components/auth/AuthStudioExperience";

export default function AdminStudioLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFF0E5]/70 p-8 text-sm text-[#6E5248]">
          Loading Brew &amp; Bite Studio Sign In...
        </div>
      }
    >
      <AuthStudioExperience />
    </Suspense>
  );
}
