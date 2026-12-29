import type { Metadata } from "next";
import { notFound } from "next/navigation";

import GuestHomeScreen from "@/components/features/home/components/GuestHomeScreen/GuestHomeScreen";
import { resolveHomeGuest } from "@/components/features/home/utils/resolveHomeGuest";

export const instant = false;

type Props = { params: Promise<{ token: string }> };

// 받는 사람의 이름 등은 메타에 넣지 않는다.
export const metadata: Metadata = {
  title: "멋토",
  description: "토마토 도장으로 전하는 마음",
  robots: { index: false, follow: false },
};

export default async function GuestHomePage({ params }: Props) {
  const { token } = await params;
  const home = await resolveHomeGuest(token);
  if (!home) {
    notFound();
  }
  return <GuestHomeScreen home={home} />;
}
