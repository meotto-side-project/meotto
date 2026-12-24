"use client";

import { type ReactNode, useId } from "react";

import Button from "@/components/ui/Button/Button";
import { useFriendSearchQuery } from "@/lib/friends/queries/useFriendSearchQuery";
import { type FriendSearchItem } from "@/lib/friends/schemas/friends";
import { useDebouncedValue } from "@/lib/hooks/useDebouncedValue";

import { FRIEND_SEARCH_MESSAGES } from "../../constants/messages";
import FriendSearchRow from "../FriendSearchRow/FriendSearchRow";

const SEARCH_DEBOUNCE_MS = 300;

interface FriendSearchResultsProps {
  query: string;
  renderAction?: (item: FriendSearchItem) => ReactNode;
}

const FriendSearchResults = ({
  query,
  renderAction,
}: FriendSearchResultsProps) => {
  const headingId = useId();
  const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const { data, isPending, isPlaceholderData, isError, isSuccess, refetch } =
    useFriendSearchQuery(debouncedQuery);
  const isSearching = query.trim() !== "";
  const searchedQuery = debouncedQuery.trim();
  const results = isSearching ? (data ?? []) : [];
  const hasResults = results.length > 0;
  const showLoading =
    isSearching && !isError && !hasResults && (isPending || isPlaceholderData);
  const showEmpty =
    isSearching && isSuccess && !isPlaceholderData && !hasResults;
  const showError = isSearching && isError;

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="text-title font-medium text-black">
        {FRIEND_SEARCH_MESSAGES.recommended}
      </h2>
      {showLoading && (
        <div
          role="status"
          aria-label={FRIEND_SEARCH_MESSAGES.loading}
          className="mt-10 flex items-center justify-center gap-2"
        >
          <span
            aria-hidden="true"
            className="size-1.5 animate-search-dot rounded-full motion-reduce:animate-none"
          />
          <span
            aria-hidden="true"
            className="size-1.5 animate-search-dot rounded-full [animation-delay:200ms] motion-reduce:animate-none"
          />
          <span
            aria-hidden="true"
            className="size-1.5 animate-search-dot rounded-full [animation-delay:400ms] motion-reduce:animate-none"
          />
        </div>
      )}
      {showEmpty && (
        <p
          role="status"
          className="mt-10 text-center text-caption text-gray-500"
        >
          <span className="block">&ldquo;{searchedQuery}&rdquo;</span>
          <span className="block">{FRIEND_SEARCH_MESSAGES.empty}</span>
        </p>
      )}
      {showError && (
        <div className="mt-10 flex flex-col items-center gap-6">
          <p role="alert" className="text-body-m text-black">
            {FRIEND_SEARCH_MESSAGES.failed}
          </p>
          <Button size="m" onClick={() => void refetch()}>
            {FRIEND_SEARCH_MESSAGES.retry}
          </Button>
        </div>
      )}
      {hasResults && (
        <ul className="mt-6.25" aria-busy={isPlaceholderData}>
          {results.map((item) => (
            <FriendSearchRow
              key={item.id}
              item={item}
              action={renderAction?.(item)}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default FriendSearchResults;
