"use client";

import { QRCodeSVG } from "qrcode.react";
import { type ComponentProps, useId } from "react";

import CopyIcon from "@/components/ui/Icon/CopyIcon";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import cn from "@/lib/helpers/cn";

import SettingsSection from "../../../settings/components/SettingsSection/SettingsSection";
import { SHARE_BOARD_MESSAGES } from "../../constants/messages";
import { copyText } from "../../utils/copyText";
import type { ShareResult } from "../../utils/shareOrCopy";
import SnsShareList from "../SnsShareList/SnsShareList";

const QR_SIZE = 100;

export type ShareBoardPanelState =
  | { status: "pending" }
  | { status: "error"; isRetrying: boolean; onRetry: () => void }
  | { status: "success"; url: string };

interface ShareBoardPanelProps extends Omit<
  ComponentProps<"section">,
  "title" | "children"
> {
  state: ShareBoardPanelState;
}

const cardClassName = "flex w-full rounded-md bg-gray-50 px-6.5";
const labelClassName = "text-body-s leading-7.5 font-medium text-gray-700";

const ShareBoardPanel = ({ state, ...props }: ShareBoardPanelProps) => {
  const urlId = useId();
  const { message: toastMessage, showToast } = useToast();

  if (state.status === "error") {
    return (
      <SettingsSection title={SHARE_BOARD_MESSAGES.title} {...props}>
        <div className="flex items-center justify-between gap-3 rounded-md bg-gray-50 py-3 pr-5.5 pl-6.5">
          <p role="alert" className="text-body-s text-gray-500">
            {SHARE_BOARD_MESSAGES.loadError}
          </p>
          <button
            type="button"
            onClick={state.onRetry}
            disabled={state.isRetrying}
            className="h-10 shrink-0 rounded-md bg-white px-3.75 text-body-s font-medium text-gray-700 disabled:opacity-50"
          >
            {SHARE_BOARD_MESSAGES.retry}
          </button>
        </div>
      </SettingsSection>
    );
  }

  const url = state.status === "success" ? state.url : null;

  const showCopyResult = (copied: boolean) => {
    showToast(
      copied
        ? SHARE_BOARD_MESSAGES.copySuccess
        : SHARE_BOARD_MESSAGES.copyFailure,
    );
  };

  const handleCopy = async () => {
    if (!url) return;
    showCopyResult(await copyText(url));
  };

  const handleShareResult = (result: ShareResult) => {
    if (result === "copied") showCopyResult(true);
    if (result === "copy-failed") showCopyResult(false);
  };

  return (
    <SettingsSection title={SHARE_BOARD_MESSAGES.title} {...props}>
      <ul aria-busy={!url} className="flex flex-col gap-2.5">
        <li
          className={cn(cardClassName, "h-32.5 items-center justify-between")}
        >
          <span className={cn("self-start pt-4", labelClassName)}>
            {SHARE_BOARD_MESSAGES.qrLabel}
          </span>
          {url ? (
            <QRCodeSVG
              value={url}
              size={QR_SIZE}
              role="img"
              aria-label={SHARE_BOARD_MESSAGES.qrAriaLabel}
              bgColor="transparent"
              fgColor="currentColor"
              className="shrink-0 text-gray-900"
            />
          ) : (
            <span
              aria-hidden="true"
              className="size-25 shrink-0 animate-pulse rounded-sm bg-gray-100"
            />
          )}
        </li>
        <li
          className={cn(
            cardClassName,
            "h-17.75 items-center justify-between gap-3 pr-5.5",
          )}
        >
          <span className={labelClassName}>
            {SHARE_BOARD_MESSAGES.linkLabel}
          </span>
          <button
            type="button"
            aria-label={SHARE_BOARD_MESSAGES.copyLinkAriaLabel}
            aria-describedby={url ? urlId : undefined}
            disabled={!url}
            onClick={handleCopy}
            className="flex h-10 max-w-47 min-w-0 items-center gap-1.75 rounded-md bg-white px-3.75 disabled:cursor-not-allowed"
          >
            {url ? (
              <>
                <CopyIcon className="size-5 shrink-0 text-gray-300" />
                <span
                  id={urlId}
                  className="min-w-0 truncate text-body-s font-medium text-gray-700"
                >
                  {url}
                </span>
              </>
            ) : (
              <span
                aria-hidden="true"
                className="block h-3.5 w-39.5 animate-pulse rounded-sm bg-gray-100"
              />
            )}
          </button>
        </li>
        <li className={cn(cardClassName, "h-19 items-center justify-between")}>
          <span className={labelClassName}>
            {SHARE_BOARD_MESSAGES.snsLabel}
          </span>
          <SnsShareList url={url} onShareResult={handleShareResult} />
        </li>
      </ul>
      <Toast message={toastMessage} />
    </SettingsSection>
  );
};

export default ShareBoardPanel;
