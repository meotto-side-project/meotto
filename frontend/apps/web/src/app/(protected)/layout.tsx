import type { Metadata } from "next";
import { type ReactNode } from "react";

import AuthGuard from "@/components/features/auth/components/AuthGuard/AuthGuard";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
