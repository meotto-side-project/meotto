import { type ReactNode } from "react";

import AuthGuard from "@/components/features/auth/components/AuthGuard/AuthGuard";

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return <AuthGuard>{children}</AuthGuard>;
}
