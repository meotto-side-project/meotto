"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import BottomSheet from "@/components/ui/BottomSheet/BottomSheet";
import Button from "@/components/ui/Button/Button";

import { FRIEND_SEARCH_MESSAGES } from "../../../friends/constants/messages";
import { useFriendsQuery } from "../../../friends/queries/useFriendsQuery";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";
import { SEND_STAMP_ROUTES } from "../../constants/routes";
import FriendSelectGrid from "../FriendSelectGrid/FriendSelectGrid";

interface FriendSelectSheetProps {
  open: boolean;
  onClose: () => void;
}

const FriendSelectSheet = ({ open, onClose }: FriendSelectSheetProps) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, isPending, isError, refetch } = useFriendsQuery();

  const keyword = query.trim().toLowerCase();
  const friends = data ?? [];
  const filtered = keyword
    ? friends.filter((friend) =>
        friend.nickname.toLowerCase().includes(keyword),
      )
    : friends;

  const selectedFriend = friends.find((friend) => friend.id === selectedId);

  const handleSelect = (friendId: number) =>
    setSelectedId((current) => (current === friendId ? null : friendId));

  const handleCompose = () => {
    if (selectedId === null) return;
    router.push(SEND_STAMP_ROUTES.message(selectedId));
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={SEND_STAMP_MESSAGES.sheetTitle}
      header={
        <input
          type="search"
          autoComplete="off"
          aria-label={SEND_STAMP_MESSAGES.searchLabel}
          placeholder={SEND_STAMP_MESSAGES.searchLabel}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-14.25 w-full rounded-md bg-gray-50 px-7 text-body-m text-black outline-none placeholder:text-gray-700/50 focus-visible:ring-2 focus-visible:ring-gray-500"
        />
      }
      action={
        selectedId !== null ? (
          <Button className="h-16.75!" onClick={handleCompose}>
            {SEND_STAMP_MESSAGES.compose}
          </Button>
        ) : undefined
      }
    >
      <p aria-live="polite" className="sr-only">
        {selectedFriend
          ? SEND_STAMP_MESSAGES.selectedAnnouncement(selectedFriend.nickname)
          : ""}
      </p>
      {isPending && (
        <p role="status" className="text-center text-body-m text-gray-700">
          {SEND_STAMP_MESSAGES.loading}
        </p>
      )}
      {isError && (
        <div className="flex flex-col items-center gap-6">
          <p role="alert" className="text-body-m text-black">
            {SEND_STAMP_MESSAGES.loadFailed}
          </p>
          <Button size="m" onClick={() => void refetch()}>
            {FRIEND_SEARCH_MESSAGES.retry}
          </Button>
        </div>
      )}
      {data && friends.length === 0 && (
        <p role="status" className="text-center text-body-m text-gray-700">
          {SEND_STAMP_MESSAGES.noFriends}
        </p>
      )}
      {data && friends.length > 0 && filtered.length === 0 && (
        <p role="status" className="text-center text-body-m text-gray-700">
          {FRIEND_SEARCH_MESSAGES.empty}
        </p>
      )}
      {filtered.length > 0 && (
        <FriendSelectGrid
          friends={filtered}
          selectedId={selectedId}
          onSelect={handleSelect}
        />
      )}
    </BottomSheet>
  );
};

export default FriendSelectSheet;
