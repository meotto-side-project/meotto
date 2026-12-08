"use client";

import { type ComponentProps } from "react";

import Avatar from "@/components/ui/Avatar/Avatar";
import Button from "@/components/ui/Button/Button";
import cn from "@/lib/helpers/cn";

import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { useMyProfileQuery } from "../../queries/useMyProfileQuery";

interface MyProfileSectionProps extends Omit<
  ComponentProps<"section">,
  "children"
> {
  onEditProfile: () => void;
}

const MyProfileSection = ({
  onEditProfile,
  className,
  ...props
}: MyProfileSectionProps) => {
  const { data, isError, refetch } = useMyProfileQuery();

  if (!data) {
    return (
      <section
        aria-label="내 프로필"
        aria-busy={!isError}
        className={cn(
          "flex min-h-61.5 flex-col items-center justify-center gap-4",
          className,
        )}
        {...props}
      >
        {isError ? (
          <>
            <p role="alert" className="text-body-m text-black">
              {ACCOUNT_MESSAGES.loadFailed}
            </p>
            <Button size="m" variant="secondary" onClick={() => void refetch()}>
              다시 시도
            </Button>
          </>
        ) : (
          <p className="text-body-m text-gray-300">불러오는 중…</p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="내 프로필"
      className={cn("flex flex-col items-center gap-5", className)}
      {...props}
    >
      <div className="flex flex-col items-center gap-3.75">
        <Avatar
          src={data.profileImageUrl}
          alt="내 프로필 사진"
          fallback="tomato"
          className="size-30.5"
        />
        <div className="flex flex-col items-center">
          <p className="text-title font-semibold text-black">{data.nickname}</p>
          {data.handle !== null && (
            <p className="text-body-s text-gray-500">@{data.handle}</p>
          )}
        </div>
      </div>
      <Button size="m" onClick={onEditProfile}>
        프로필 변경
      </Button>
    </section>
  );
};

export default MyProfileSection;
