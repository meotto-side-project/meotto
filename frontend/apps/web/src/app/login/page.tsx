import type { Metadata } from "next";
import { Suspense } from "react";

import LoginScreen from "@/components/features/auth/components/LoginScreen";

export const metadata: Metadata = {
  title: "로그인 | 멋토",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ error?: string | string[] }>;

const LoginWithAuthError = async ({
  searchParams,
}: {
  searchParams: SearchParams;
}) => {
  const { error } = await searchParams;
  return (
    <LoginScreen authError={typeof error === "string" ? error : undefined} />
  );
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense fallback={<LoginScreen />}>
      <LoginWithAuthError searchParams={searchParams} />
    </Suspense>
  );
}
