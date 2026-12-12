import { type ComponentProps, useId } from "react";

import BottomTabBar from "@/components/ui/BottomTabBar/BottomTabBar";
import Button from "@/components/ui/Button/Button";
import Logo from "@/components/ui/Logo/Logo";
import cn from "@/lib/helpers/cn";

interface FriendsTabScreenProps extends ComponentProps<"main"> {
  onSearchClick: () => void;
  onAddFriendClick: () => void;
  onTabSelect: ComponentProps<typeof BottomTabBar>["onSelect"];
}

const FriendsTabScreen = ({
  onSearchClick,
  onAddFriendClick,
  onTabSelect,
  children,
  className,
  ...props
}: FriendsTabScreenProps) => {
  const listHeadingId = useId();

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-white px-6.75 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)]",
        className,
      )}
      {...props}
    >
      <h1 className="sr-only">친구</h1>
      <header className="py-2.5">
        <Logo className="w-28.75 text-black" />
      </header>
      <div className="mt-4.5 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onSearchClick}
          className="flex h-15.5 w-full items-center rounded-md bg-gray-50 px-7.5 text-body-m text-gray-700/50"
        >
          친구 이름 검색
        </button>
        <Button size="m" className="gap-2" onClick={onAddFriendClick}>
          <span aria-hidden="true">+</span>
          친구 추가하기
        </Button>
      </div>
      <section aria-labelledby={listHeadingId} className="mt-8.75">
        <h2 id={listHeadingId} className="text-title font-medium text-black">
          친구 목록
        </h2>
        <div className="mt-6.25">{children}</div>
      </section>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)] bg-linear-to-b from-gray-50/0 to-gray-50" />
      <BottomTabBar
        activeTab="friend"
        onSelect={onTabSelect}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*2.25)] left-1/2 -translate-x-1/2"
      />
    </main>
  );
};

export default FriendsTabScreen;
