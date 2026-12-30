"use client";

import { useRouter } from "next/navigation";

import BadgeCollectionScreen from "@/components/features/board/components/BadgeCollectionScreen/BadgeCollectionScreen";

export default function BadgesPage() {
  const router = useRouter();

  return <BadgeCollectionScreen onBack={() => router.back()} />;
}
