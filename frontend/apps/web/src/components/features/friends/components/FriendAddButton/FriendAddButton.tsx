"use client";

import { type ComponentProps } from "react";

import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import { ApiError, isSessionEnded } from "@/lib/api/ApiError";
import { useAddFriendMutation } from "@/lib/friends/queries/useAddFriendMutation";
import cn from "@/lib/helpers/cn";

import { FRIEND_ERROR_NAMES } from "../../constants/errorNames";
import { FRIEND_MESSAGES } from "../../constants/messages";

const DEFAULT_LABEL = "친구 추가";
const FRIEND_LABEL = "친구";

interface FriendAddButtonProps extends Omit<
  ComponentProps<"button">,
  "children" | "onClick" | "disabled" | "type" | "aria-label"
> {
  friendId: number;
  nickname: string;
  isFriend: boolean;
  label?: string;
}

const getErrorMessage = (error: unknown) => {
  if (error instanceof ApiError) {
    if (error.code === FRIEND_ERROR_NAMES.cannotAddSelf) {
      return FRIEND_MESSAGES.cannotAddSelf;
    }
    if (error.code === FRIEND_ERROR_NAMES.memberNotFound) {
      return FRIEND_MESSAGES.memberNotFound;
    }
  }
  return FRIEND_MESSAGES.serverError;
};

const FriendAddButton = ({
  friendId,
  nickname,
  isFriend,
  label = DEFAULT_LABEL,
  className,
  ...props
}: FriendAddButtonProps) => {
  const { mutate, isPending, isSuccess } = useAddFriendMutation();
  const { message, showToast } = useToast();

  const added = isFriend || isSuccess;
  const text = added ? FRIEND_LABEL : label;

  const addFriend = () => {
    if (added || isPending) return;
    mutate(
      { friendId },
      {
        onError: (error) => {
          if (!isSessionEnded(error)) showToast(getErrorMessage(error));
        },
      },
    );
  };

  return (
    <>
      <button
        type="button"
        aria-label={`${nickname} ${text}`}
        disabled={added || isPending}
        onClick={addFriend}
        className={cn(
          "shrink-0 rounded-sm p-2.5 text-label leading-7.5 font-medium disabled:cursor-default",
          added ? "bg-tomato text-white" : "bg-logo-red/10 text-tomato",
          className,
        )}
        {...props}
      >
        {text}
      </button>
      {message && <Toast message={message} />}
    </>
  );
};

export default FriendAddButton;
