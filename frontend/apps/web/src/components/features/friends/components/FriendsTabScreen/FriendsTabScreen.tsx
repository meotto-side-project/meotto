"use client";

import { type ComponentProps, type ReactNode, useId, useRef } from "react";

import BottomTabBar from "@/components/ui/BottomTabBar/BottomTabBar";
import Button from "@/components/ui/Button/Button";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import Logo from "@/components/ui/Logo/Logo";
import cn from "@/lib/helpers/cn";

interface FriendsTabScreenProps extends Omit<
  ComponentProps<"main">,
  "children"
> {
  searching: boolean;
  query: string;
  onQueryChange: (query: string) => void;
  onSearchStart: () => void;
  onSearchCancel: () => void;
  onAddFriendClick: () => void;
  onTabSelect: ComponentProps<typeof BottomTabBar>["onSelect"];
  searchResults?: ReactNode;
  children?: ReactNode;
}

const COLLAPSE_BASE =
  "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none";

const FriendsTabScreen = ({
  searching,
  query,
  onQueryChange,
  onSearchStart,
  onSearchCancel,
  onAddFriendClick,
  onTabSelect,
  searchResults,
  children,
  className,
  ...props
}: FriendsTabScreenProps) => {
  const listHeadingId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    onQueryChange("");
    inputRef.current?.focus();
  };

  const handleCancel = () => {
    inputRef.current?.blur();
    onSearchCancel();
  };

  const handleAddFriendClick = () => {
    onAddFriendClick();
    inputRef.current?.focus();
  };

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col overflow-x-clip bg-white px-6.75 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)]",
        className,
      )}
      {...props}
    >
      <h1 className="sr-only">친구</h1>
      <header className="py-2.5">
        <Logo className="w-28.75 text-black" />
      </header>
      <div className="mt-4.5 flex items-center">
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            type="text"
            aria-label="친구 이름 검색"
            placeholder={searching ? "이름 검색" : "친구 이름 검색"}
            value={query}
            onFocus={onSearchStart}
            onChange={(event) => onQueryChange(event.target.value)}
            className={cn(
              "h-15.25 w-full rounded-md bg-gray-50 pl-7.5 text-body-m text-black outline-none placeholder:text-gray-700/50",
              query ? "pr-16" : "pr-7.5",
            )}
          />
          <IconButton
            variant="clear"
            label="이름 검색 지우기"
            inert={!query}
            className={cn(
              "absolute top-1/2 right-4.5 -translate-y-1/2 transition-opacity duration-200 motion-reduce:transition-none",
              query ? "opacity-100" : "opacity-0",
            )}
            onClick={handleClear}
          >
            <CloseIcon className="size-6" />
          </IconButton>
        </div>
        <div
          inert={!searching}
          className={cn(
            "shrink-0 transition-[width,margin,opacity] duration-300 ease-out motion-reduce:transition-none",
            searching ? "ml-2.5 w-17.75 opacity-100" : "ml-0 w-0 opacity-0",
          )}
        >
          <button
            type="button"
            onClick={handleCancel}
            className="h-15.25 w-17.75 shrink-0 rounded-lg bg-white/50 text-body-m text-gray-800 shadow-modal"
          >
            취소
          </button>
        </div>
      </div>
      <div
        inert={searching}
        className={cn(
          COLLAPSE_BASE,
          searching
            ? "grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-2.5">
            <Button size="m" className="gap-2" onClick={handleAddFriendClick}>
              <span aria-hidden="true">+</span>
              친구 추가하기
            </Button>
          </div>
        </div>
      </div>
      <div
        inert={searching}
        className={cn(
          COLLAPSE_BASE,
          searching
            ? "grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <section aria-labelledby={listHeadingId} className="pt-8.75">
            <h2
              id={listHeadingId}
              className="text-title font-medium text-black"
            >
              친구 목록
            </h2>
            <div className="mt-6.25">{children}</div>
          </section>
        </div>
      </div>
      <div
        inert={!searching}
        className={cn(
          COLLAPSE_BASE,
          searching
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-8.75">{searchResults}</div>
        </div>
      </div>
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
