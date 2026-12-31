"use client";

import { useId } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import Button from "@/components/ui/Button/Button";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useBoardFriendsQuery } from "../../queries/useBoardFriendsQuery";

const BoardFriendsSection = () => {
  const titleId = useId();
  const friends = useBoardFriendsQuery();

  const renderBody = () => {
    if (friends.isPending) {
      return (
        <p role="status" className="text-body-m text-gray-500">
          {BOARD_MESSAGES.friendsLoading}
        </p>
      );
    }

    if (friends.isError && friends.data === undefined) {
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
        className="flex flex-col gap-2.5"
      >
        {friends.data.map((friend) => (
          <li
            key={friend.friendId}
            className="flex min-w-0 items-center justify-between gap-3 border-b border-gray-100 pb-2.5 last:border-b-0 last:pb-0"
          >
            <div className="flex min-w-0 items-center gap-3.75">
              <Avatar
                src={friend.profileImageUrl}
                fallback="tomato"
                alt={BOARD_MESSAGES.friendProfile(friend.nickname)}
                className="size-10! shrink-0"
              />
              <span className="min-w-0 truncate text-label font-medium text-gray-700">
                {friend.nickname}
              </span>
            </div>
            <span className="flex shrink-0 items-center text-label font-medium text-gray-700">
              <span className="sr-only">
                {BOARD_MESSAGES.friendExchangeCount(
                  friend.nickname,
                  friend.exchangeCount,
                )}
              </span>
              <span aria-hidden="true" className="flex items-center gap-2.5">
                <TomatoSymbol className="w-6.25" />
                {BOARD_MESSAGES.totalCount(friend.exchangeCount)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section
      aria-labelledby={titleId}
      className="mt-6 -mb-[calc(env(safe-area-inset-bottom)+var(--spacing)*30)] flex flex-1 flex-col gap-6.25 bg-white px-6.75 pt-8 pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*30)]"
    >
      <h2 id={titleId} className="text-title font-medium text-black">
        {BOARD_MESSAGES.friendsTitle}
      </h2>
      {renderBody()}
    </section>
  );
};

export default BoardFriendsSection;
