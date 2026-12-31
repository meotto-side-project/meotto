"use client";

import Avatar from "@/components/ui/Avatar/Avatar";
import Button from "@/components/ui/Button/Button";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardFriendsQuery } from "../../queries/useBoardFriendsQuery";

const BoardFriendsSection = () => {
  const friends = useBoardFriendsQuery();

  const renderBody = () => {
    if (friends.isPending) {
      return (
        <p role="status" className="text-body-m text-gray-500">
          {BOARD_MESSAGES.friendsLoading}
        </p>
      );
    }

    if (friends.isError) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body-m text-gray-500">
            {BOARD_MESSAGES.friendsLoadFailed}
          </p>
          <Button
            size="m"
            variant="secondary"
            disabled={friends.isFetching}
            onClick={() => void friends.refetch()}
          >
            {BOARD_MESSAGES.retry}
          </Button>
        </div>
      );
    }

    if (friends.data.length === 0) {
      return (
        <p className="text-body-m text-gray-500">
          {BOARD_MESSAGES.friendsEmpty}
        </p>
      );
    }

    return (
      <ul
        aria-label={BOARD_MESSAGES.friendsListLabel}
        className="flex flex-col gap-4"
      >
        {friends.data.map((friend) => (
          <li
            key={friend.friendId}
            className="flex min-w-0 items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-3.75">
              <Avatar
                src={friend.profileImageUrl}
                fallback="tomato"
                alt={BOARD_MESSAGES.friendProfile(friend.nickname)}
                className="size-10! shrink-0"
              />
              <span className="min-w-0 truncate text-body-m font-medium text-gray-800">
                {friend.nickname}
              </span>
            </div>
            <span
              aria-label={BOARD_MESSAGES.friendExchangeCount(
                friend.nickname,
                friend.exchangeCount,
              )}
              className="flex shrink-0 items-center gap-1.5 text-body-m font-medium text-gray-800"
            >
              <TomatoSymbol aria-hidden="true" className="w-6" />
              {BOARD_MESSAGES.totalCount(friend.exchangeCount)}
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section
      aria-labelledby="board-friends-title"
      className="mx-6.75 mt-6 flex flex-col gap-4"
    >
      <h2
        id="board-friends-title"
        className="text-body-m font-medium text-gray-800"
      >
        {BOARD_MESSAGES.friendsTitle}
      </h2>
      {renderBody()}
    </section>
  );
};

export default BoardFriendsSection;
