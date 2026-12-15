import { type ComponentProps } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import CheckIcon from "@/components/ui/Icon/CheckIcon";
import cn from "@/lib/helpers/cn";

import { type FriendListItem } from "../../../friends/schemas/friends";
import { SEND_STAMP_MESSAGES } from "../../constants/messages";

interface FriendSelectGridProps extends Omit<ComponentProps<"ul">, "onSelect"> {
  friends: FriendListItem[];
  selectedId: number | null;
  onSelect: (friendId: number) => void;
}

const FriendSelectGrid = ({
  friends,
  selectedId,
  onSelect,
  className,
  ...props
}: FriendSelectGridProps) => (
  <ul
    aria-label={SEND_STAMP_MESSAGES.friendListLabel}
    className={cn(
      "grid grid-cols-[repeat(3,5rem)] justify-center gap-x-7.5 gap-y-6.5",
      className,
    )}
    {...props}
  >
    {friends.map((friend) => {
      const selected = friend.id === selectedId;
      return (
        <li key={friend.id}>
          <button
            type="button"
            aria-pressed={selected}
            onClick={() => onSelect(friend.id)}
            className="flex w-full flex-col items-center gap-2.5"
          >
            <span className="relative block size-20 shrink-0">
              <Avatar
                src={friend.profileImageUrl}
                alt=""
                fallback="tomato"
                className="size-20!"
              />
              {selected && (
                <span
                  aria-hidden="true"
                  data-testid="friend-selected-check"
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-gray-800 text-white"
                >
                  <CheckIcon />
                </span>
              )}
            </span>
            <span className="block w-full truncate text-center text-caption leading-none font-medium text-gray-700">
              {friend.nickname}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

export default FriendSelectGrid;
