import type { Metadata } from "next";
import { type ReactNode } from "react";

import AuthGuard from "@/components/features/auth/components/AuthGuard/AuthGuard";
import AttendanceCheckIn from "@/components/features/board/components/AttendanceCheckIn/AttendanceCheckIn";
import FcmTokenRegistrar from "@/components/features/notification/components/FcmTokenRegistrar/FcmTokenRegistrar";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <AttendanceCheckIn />
      <FcmTokenRegistrar />
      {children}
    </AuthGuard>
  );
}
