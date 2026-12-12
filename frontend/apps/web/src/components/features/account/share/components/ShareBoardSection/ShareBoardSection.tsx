"use client";

import { type ComponentProps } from "react";

import { useShareLinkQuery } from "../../queries/useShareLinkQuery";
import ShareBoardPanel, {
  type ShareBoardPanelState,
} from "../ShareBoardPanel/ShareBoardPanel";

type ShareBoardSectionProps = Omit<
  ComponentProps<typeof ShareBoardPanel>,
  "state"
>;

const ShareBoardSection = (props: ShareBoardSectionProps) => {
  const { data, isError, isFetching, refetch } = useShareLinkQuery();

  const state: ShareBoardPanelState = data
    ? { status: "success", url: data.url }
    : isError
      ? {
          status: "error",
          isRetrying: isFetching,
          onRetry: () => {
            void refetch();
          },
        }
      : { status: "pending" };

  return <ShareBoardPanel state={state} {...props} />;
};

export default ShareBoardSection;
