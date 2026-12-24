"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import Button from "@/components/ui/Button/Button";
import { useFriendsQuery } from "@/lib/friends/queries/useFriendsQuery";

import { FRIEND_ROUTES } from "../../constants/routes";
import FriendAddButton from "../FriendAddButton/FriendAddButton";
import FriendSearchResults from "../FriendSearchResults/FriendSearchResults";
import FriendsList from "../FriendsList/FriendsList";
import FriendsTabScreen from "../FriendsTabScreen/FriendsTabScreen";

const FriendsScreen = () => {
  const router = useRouter();
  const friends = useFriendsQuery();
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");

  return (
    <FriendsTabScreen
      searching={searching}
      query={query}
      onQueryChange={setQuery}
      onSearchStart={() => setSearching(true)}
      onSearchCancel={() => {
        setSearching(false);
        setQuery("");
      }}
      onAddFriendClick={() => setSearching(true)}
      searchResults={
        <FriendSearchResults
          query={query}
          renderAction={(item) => (
            <FriendAddButton
              friendId={item.id}
              nickname={item.nickname}
              isFriend={item.isFriend}
            />
          )}
        />
      }
      onTabSelect={(tab) => {
        if (tab === "home") router.push(FRIEND_ROUTES.home);
        if (tab === "my") router.push(FRIEND_ROUTES.my);
      }}
    >
      {friends.isPending ? (
        <p role="status" className="text-body-m text-gray-500">
          친구 목록을 불러오고 있어요.
        </p>
      ) : friends.isError ? (
        <div className="flex flex-col gap-4">
          <p role="alert" className="text-body-m text-gray-500">
            친구 목록을 불러오지 못했어요.
          </p>
          <Button
            size="m"
            variant="secondary"
            disabled={friends.isFetching}
            onClick={() => void friends.refetch()}
          >
            다시 시도
          </Button>
        </div>
      ) : friends.data.length === 0 ? (
        <p role="status" className="text-body-m text-gray-500">
          아직 친구가 없어요. 친구를 추가해 보세요.
        </p>
      ) : (
        <FriendsList friends={friends.data} />
      )}
    </FriendsTabScreen>
  );
};

export default FriendsScreen;
