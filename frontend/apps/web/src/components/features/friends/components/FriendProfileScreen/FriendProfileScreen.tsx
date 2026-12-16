"use client";

import { useRouter } from "next/navigation";
import { type ComponentProps, useState } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import Button from "@/components/ui/Button/Button";
import ChevronLeftIcon from "@/components/ui/Icon/ChevronLeftIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import { ApiError, isSessionEnded } from "@/lib/api/ApiError";
import cn from "@/lib/helpers/cn";

import { FRIEND_ERROR_NAMES } from "../../constants/errorNames";
import {
  FRIEND_MESSAGES,
  FRIEND_PROFILE_MESSAGES,
} from "../../constants/messages";
import { FRIEND_ROUTES } from "../../constants/routes";
import { useFriendProfileQuery } from "../../queries/useFriendProfileQuery";
import FriendAddButton from "../FriendAddButton/FriendAddButton";

interface FriendProfileScreenProps extends ComponentProps<"main"> {
  memberId: number;
}

const getErrorMessage = (error: unknown) =>
  error instanceof ApiError && error.code === FRIEND_ERROR_NAMES.memberNotFound
    ? FRIEND_MESSAGES.memberNotFound
    : FRIEND_MESSAGES.serverError;

const FriendProfileScreen = ({
  memberId,
  className,
  ...props
}: FriendProfileScreenProps) => {
  const router = useRouter();
  const profile = useFriendProfileQuery(memberId);
  // 친구 추가 후 isFriend가 true로 갱신돼도 버튼이 토마토 보내기로 바뀌지 않도록 첫 로드 시점 값을 고정한다
  const [loadedAsFriend, setLoadedAsFriend] = useState<boolean | null>(null);
  if (profile.isSuccess && !profile.isFetching && loadedAsFriend === null) {
    setLoadedAsFriend(profile.data.isFriend);
  }
  const resolving =
    profile.isPending || (!profile.isError && loadedAsFriend === null);
  const sessionEnded = profile.isError && isSessionEnded(profile.error);
  const errorMessage = profile.isError ? getErrorMessage(profile.error) : null;

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-white px-6.75 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),2rem)]",
        className,
      )}
      {...props}
    >
      <header className="flex h-11.5 items-center">
        <IconButton
          label={FRIEND_PROFILE_MESSAGES.back}
          onClick={() => router.back()}
        >
          <ChevronLeftIcon />
        </IconButton>
      </header>
      {resolving ? (
        <p role="status" className="mt-8 text-center text-body-m text-gray-500">
          {FRIEND_PROFILE_MESSAGES.loading}
        </p>
      ) : profile.isError ? (
        !sessionEnded && (
          <div className="mt-8 flex flex-col items-center gap-6">
            <p role="alert" className="text-body-m text-black">
              {errorMessage}
            </p>
            {errorMessage === FRIEND_MESSAGES.serverError && (
              <Button
                size="m"
                variant="secondary"
                disabled={profile.isFetching}
                onClick={() => void profile.refetch()}
              >
                {FRIEND_PROFILE_MESSAGES.retry}
              </Button>
            )}
          </div>
        )
      ) : (
        <div className="mt-4 flex flex-col items-center gap-5">
          <Avatar
            src={profile.data.profileImageUrl}
            alt={`${profile.data.nickname} 프로필`}
            className="size-32.5"
          />
          <div className="flex flex-col items-center">
            <h1 className="text-body-m font-bold text-gray-700">
              {profile.data.nickname}
            </h1>
            {profile.data.handle && (
              <p className="text-body-m font-medium text-black">
                @{profile.data.handle}
              </p>
            )}
          </div>
          <div className="w-full py-2.5">
            {loadedAsFriend ? (
              <Button
                size="m"
                className="rounded-full"
                onClick={() => router.push(FRIEND_ROUTES.sendStamp(memberId))}
              >
                {FRIEND_PROFILE_MESSAGES.sendTomato}
              </Button>
            ) : (
              <FriendAddButton
                size="large"
                friendId={profile.data.id}
                nickname={profile.data.nickname}
                isFriend={profile.data.isFriend}
                label={FRIEND_PROFILE_MESSAGES.addFriend}
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default FriendProfileScreen;
