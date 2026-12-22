import Link from "next/link";
import { type ComponentProps } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import { type FriendListItem } from "@/lib/friends/schemas/friends";
import cn from "@/lib/helpers/cn";

import { FRIEND_ROUTES } from "../../constants/routes";

interface FriendsListProps extends ComponentProps<"ul"> {
  friends: FriendListItem[];
}

const FriendsList = ({ friends, className, ...props }: FriendsListProps) => (
  <ul
    aria-label="친구 목록"
    className={cn("divide-y divide-gray-100", className)}
    {...props}
  >
    {friends.map((friend) => (
      <li key={friend.id}>
        <Link
          href={FRIEND_ROUTES.profile(friend.id)}
          prefetch={false}
          className="flex min-w-0 items-center gap-3.75 py-2.5 text-gray-700"
        >
          <Avatar
            src={friend.profileImageUrl}
            alt={`${friend.nickname} 프로필`}
            className="size-13.75! shrink-0"
          />
          <span className="min-w-0">
            <span className="block truncate text-body-m font-medium">
              {friend.nickname}
            </span>
            {friend.handle && (
              <span className="block truncate text-body-s text-gray-500">
                @{friend.handle}
              </span>
            )}
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

export default FriendsList;
