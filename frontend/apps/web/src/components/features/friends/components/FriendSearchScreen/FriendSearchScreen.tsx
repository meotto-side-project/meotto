"use client";

import { type ComponentProps, type ReactNode, useRef, useState } from "react";

import BottomTabBar from "@/components/ui/BottomTabBar/BottomTabBar";
import Button from "@/components/ui/Button/Button";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import Logo from "@/components/ui/Logo/Logo";
import { useFriendSearchQuery } from "@/lib/friends/queries/useFriendSearchQuery";
import { type FriendSearchItem } from "@/lib/friends/schemas/friends";
import cn from "@/lib/helpers/cn";

import { FRIEND_SEARCH_MESSAGES } from "../../constants/messages";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import FriendSearchRow from "../FriendSearchRow/FriendSearchRow";

const SEARCH_DEBOUNCE_MS = 300;

interface FriendSearchScreenProps extends ComponentProps<"main"> {
  initialQuery?: string;
  onCancel: () => void;
  onTabSelect: ComponentProps<typeof BottomTabBar>["onSelect"];
  renderAction?: (item: FriendSearchItem) => ReactNode;
}

const FriendSearchScreen = ({
  initialQuery = "",
  onCancel,
  onTabSelect,
  renderAction,
  className,
  ...props
}: FriendSearchScreenProps) => {
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const { data, isPending, isPlaceholderData, isError, isSuccess, refetch } =
    useFriendSearchQuery(debouncedQuery);
  const isSearching = query.trim() !== "";
  const results = isSearching ? (data ?? []) : [];
  const hasResults = results.length > 0;
  const showLoading =
    isSearching && !isError && !hasResults && (isPending || isPlaceholderData);
  const showEmpty =
    isSearching && isSuccess && !isPlaceholderData && !hasResults;
  const showError = isSearching && isError;

  const handleClear = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <main
      className={cn(
        "flex min-h-dvh flex-col bg-white px-6.75 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)]",
        className,
      )}
      {...props}
    >
      <h1 className="sr-only">친구 검색</h1>
      <header className="py-2.5">
        <Logo className="w-28.75 text-black" />
      </header>
      <div className="mt-4.5 flex items-center gap-2.5">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            aria-label="이름 검색"
            placeholder="이름 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className={cn(
              "h-15.25 w-full rounded-md bg-gray-50 pl-7.5 text-body-m text-black outline-none placeholder:text-gray-700/50",
              query ? "pr-16" : "pr-7.5",
            )}
          />
          {query && (
            <IconButton
              variant="clear"
              label="이름 검색 지우기"
              className="absolute top-1/2 right-4.5 -translate-y-1/2"
              onClick={handleClear}
            >
              <CloseIcon className="size-6" />
            </IconButton>
          )}
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="h-15.25 w-17.75 shrink-0 rounded-lg bg-white/50 text-body-m text-gray-800 shadow-modal"
        >
          취소
        </button>
      </div>
      {(showLoading || showEmpty || showError) && (
        <div className="flex flex-1 flex-col items-center justify-center">
          {showLoading && (
            <p role="status" className="text-body-m text-gray-700">
              {FRIEND_SEARCH_MESSAGES.loading}
            </p>
          )}
          {showEmpty && (
            <p role="status" className="text-body-m text-gray-700">
              {FRIEND_SEARCH_MESSAGES.empty}
            </p>
          )}
          {showError && (
            <div className="flex flex-col items-center gap-6">
              <p role="alert" className="text-body-m text-black">
                {FRIEND_SEARCH_MESSAGES.failed}
              </p>
              <Button size="m" onClick={() => void refetch()}>
                {FRIEND_SEARCH_MESSAGES.retry}
              </Button>
            </div>
          )}
        </div>
      )}
      {hasResults && (
        <ul className="mt-8.75" aria-busy={isPlaceholderData}>
          {results.map((item) => (
            <FriendSearchRow
              key={item.id}
              item={item}
              action={renderAction?.(item)}
            />
          ))}
        </ul>
      )}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[calc(env(safe-area-inset-bottom)+var(--spacing)*29.5)] bg-linear-to-b from-gray-50/0 to-gray-50" />
      <BottomTabBar
        activeTab="friend"
        onSelect={onTabSelect}
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+var(--spacing)*2.25)] left-1/2 -translate-x-1/2"
      />
    </main>
  );
};

export default FriendSearchScreen;
