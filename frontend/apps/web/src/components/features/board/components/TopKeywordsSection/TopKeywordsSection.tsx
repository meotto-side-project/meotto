"use client";

import { useId } from "react";

import Button from "@/components/ui/Button/Button";

import { BOARD_MESSAGES } from "../../constants/messages";
import { useTopKeywordsQuery } from "../../queries/useTopKeywordsQuery";

const TopKeywordsSection = () => {
  const titleId = useId();
  const topKeywords = useTopKeywordsQuery();

  const renderBody = () => {
    if (topKeywords.isPending) {
      return (
        <p role="status" className="text-body-m text-gray-500">
          {BOARD_MESSAGES.topKeywordsLoading}
        </p>
      );
    }

    if (topKeywords.isError) {
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body-m text-gray-500">
            {BOARD_MESSAGES.topKeywordsLoadFailed}
          </p>
          <Button
            size="m"
            variant="secondary"
            className="w-auto bg-white px-5"
            disabled={topKeywords.isFetching}
            onClick={() => void topKeywords.refetch()}
          >
            {BOARD_MESSAGES.retry}
          </Button>
        </div>
      );
    }

    if (topKeywords.data.length === 0) {
      return (
        <p className="text-body-m text-gray-500">
          {BOARD_MESSAGES.topKeywordsEmpty}
        </p>
      );
    }

    return (
      <ul aria-labelledby={titleId} className="flex flex-wrap gap-2.5">
        {topKeywords.data.map(({ keyword }) => (
          <li
            key={keyword}
            className="flex h-9 items-center rounded-full bg-white px-3.25 text-label font-medium text-gray-800"
          >
            {keyword}
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section
      aria-labelledby={titleId}
      className="mx-6.75 mt-4 flex flex-col gap-4 rounded-sm bg-gray-50 p-5"
    >
      <h2 id={titleId} className="text-title font-medium text-black">
        {BOARD_MESSAGES.topKeywordsTitle}
      </h2>
      {renderBody()}
    </section>
  );
};

export default TopKeywordsSection;
