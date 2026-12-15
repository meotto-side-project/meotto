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
import { FRIEND_MESSAGES } from "../../constants/messages";
import { useFriendProfileQuery } from "../../queries/useFriendProfileQuery";
import FriendAddButton from "../FriendAddButton/FriendAddButton";

interface FriendProfileScreenProps extends ComponentProps<"main"> {
  memberId: number;
  onSendTomato?: () => void;
}

const getErrorMessage = (error: unknown) =>
  error instanceof ApiError && error.code === FRIEND_ERROR_NAMES.memberNotFound
    ? FRIEND_MESSAGES.memberNotFound
    : FRIEND_MESSAGES.serverError;

const FriendProfileScreen = ({
  memberId,
  onSendTomato,
  className,
  ...props
}: FriendProfileScreenProps) => {
  const router = useRouter();
  const profile = useFriendProfileQuery(memberId);
  const [loadedAsFriend, setLoadedAsFriend] = useState<boolean | null>(null);
  if (profile.data && loadedAsFriend === null) {
    setLoadedAsFriend(profile.data.isFriend);
  }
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
        <IconButton label="뒤로가기" onClick={() => router.back()}>
          <ChevronLeftIcon />
        </IconButton>
      </header>
      {profile.isPending ? (
        <p role="status" className="mt-8 text-center text-body-m text-gray-500">
          프로필을 불러오고 있어요.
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
                다시 시도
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
              <Button size="m" className="rounded-full" onClick={onSendTomato}>
                토마토 보내기
              </Button>
            ) : (
              <FriendAddButton
                size="large"
                friendId={profile.data.id}
                nickname={profile.data.nickname}
                isFriend={false}
                label="친구 추가하기"
              />
            )}
          </div>
        </div>
      )}
    </main>
  );
};

export default FriendProfileScreen;
