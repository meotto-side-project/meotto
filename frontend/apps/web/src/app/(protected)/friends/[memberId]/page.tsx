import { notFound } from "next/navigation";

import FriendProfileScreen from "@/components/features/friends/components/FriendProfileScreen/FriendProfileScreen";

type Props = { params: Promise<{ memberId: string }> };

export default async function FriendProfilePage({ params }: Props) {
  const { memberId } = await params;
  const id = Number(memberId);
  if (!/^\d+$/.test(memberId) || !Number.isSafeInteger(id) || id <= 0) {
    notFound();
  }
  return <FriendProfileScreen key={id} memberId={id} />;
}
