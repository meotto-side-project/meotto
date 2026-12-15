import type { Metadata } from "next";

import LoginScreen from "@/components/features/auth/components/LoginScreen";

export const metadata: Metadata = {
  title: "로그인 | 멋토",
  robots: { index: false, follow: false },
};

type LoginPageProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error } = await searchParams;
  return (
    <LoginScreen authError={typeof error === "string" ? error : undefined} />
  );
}
