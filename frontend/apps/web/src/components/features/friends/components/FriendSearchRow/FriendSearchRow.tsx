import { type ComponentProps, type ReactNode } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import { type FriendSearchItem } from "@/lib/friends/schemas/friends";
import cn from "@/lib/helpers/cn";

interface FriendSearchRowProps extends Omit<ComponentProps<"li">, "children"> {
  item: FriendSearchItem;
  action?: ReactNode;
}

const FriendSearchRow = ({
  item,
  action,
  className,
  ...props
}: FriendSearchRowProps) => {
  return (
    <li
      className={cn(
        "flex items-center justify-between gap-3 border-b border-gray-100 py-2.5 last:border-b-0",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 items-center gap-3.75">
        <Avatar
          src={item.profileImageUrl}
          alt={`${item.nickname} 프로필`}
          className="size-13.75! shrink-0"
        />
        <p className="flex min-w-0 items-baseline gap-3.75">
          <span className="truncate text-body-m font-medium text-gray-700">
            {item.nickname}
          </span>
          {item.handle && (
            <span className="truncate text-body-m font-medium text-black">
              @{item.handle}
            </span>
          )}
        </p>
      </div>
      {action}
    </li>
  );
};

export default FriendSearchRow;
