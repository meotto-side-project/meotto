import type { Metadata } from "next";
import { type ReactNode } from "react";

import AuthGuard from "@/components/features/auth/components/AuthGuard/AuthGuard";
import AttendanceCheckIn from "@/components/features/board/components/AttendanceCheckIn/AttendanceCheckIn";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <AttendanceCheckIn />
      {children}
    </AuthGuard>
  );
}
