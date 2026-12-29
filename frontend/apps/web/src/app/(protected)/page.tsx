"use client";

import { useState } from "react";

import HomeScreen from "@/components/features/home/components/HomeScreen/HomeScreen";
import FriendSelectSheet from "@/components/features/send-stamp/components/FriendSelectSheet/FriendSelectSheet";

export default function HomePage() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <>
      <HomeScreen onAddClick={() => setSheetOpen(true)} />
      <FriendSelectSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}
