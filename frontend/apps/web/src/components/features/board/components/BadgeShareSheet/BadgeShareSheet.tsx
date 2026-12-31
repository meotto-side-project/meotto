"use client";

import Image from "next/image";
import { type ComponentProps, type ComponentType } from "react";

import BottomSheet from "@/components/ui/BottomSheet/BottomSheet";
import Button from "@/components/ui/Button/Button";
import CloseIcon from "@/components/ui/Icon/CloseIcon";
import DownloadIcon from "@/components/ui/Icon/DownloadIcon";
import MoreIcon from "@/components/ui/Icon/MoreIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import KakaoIcon from "@/components/ui/SocialIcon/KakaoIcon";
import NaverIcon from "@/components/ui/SocialIcon/NaverIcon";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/components/ui/Toast/useToast";
import cn from "@/lib/helpers/cn";

import KakaoSdkScript from "../../../account/share/components/KakaoSdkScript/KakaoSdkScript";
import { shareToKakao } from "../../../account/share/utils/kakaoSdk";
import {
  shareOrCopy,
  type ShareResult,
} from "../../../account/share/utils/shareOrCopy";
import { getNaverShareUrl } from "../../../account/share/utils/shareUrls";
import { type BadgeItem } from "../../constants/badges";
import { BADGE_SHARE_MESSAGES } from "../../constants/messages";
import { saveImage } from "../../utils/saveImage";

type ShareAction =
  | { kind: "link"; getHref: (url: string, text: string) => string }
  | { kind: "share"; run: (url: string, text: string) => Promise<ShareResult> }
  | { kind: "save" };

interface ShareTarget {
  id: string;
  label: string;
  Icon: ComponentType<ComponentProps<"svg">>;
  className: string;
  action: ShareAction;
}

const SHARE_TARGETS: readonly ShareTarget[] = [
  {
    id: "kakao",
    label: BADGE_SHARE_MESSAGES.kakao,
    Icon: KakaoIcon,
    className: "bg-kakao text-gray-900",
    action: { kind: "share", run: shareToKakao },
  },
  {
    id: "naver",
    label: BADGE_SHARE_MESSAGES.naver,
    Icon: NaverIcon,
    className: "bg-naver text-white",
    action: { kind: "link", getHref: getNaverShareUrl },
  },
  {
    id: "save",
    label: BADGE_SHARE_MESSAGES.save,
    Icon: DownloadIcon,
    className: "bg-white text-gray-900",
    action: { kind: "save" },
  },
  {
    id: "more",
    label: BADGE_SHARE_MESSAGES.more,
    Icon: MoreIcon,
    className: "bg-white text-gray-900",
    action: { kind: "share", run: shareOrCopy },
  },
];

const targetClassName = "flex flex-col items-center gap-2.5";
const circleClassName = "flex size-12 items-center justify-center rounded-full";
const labelClassName = "text-label font-normal text-gray-700";

interface BadgeShareSheetProps {
  badge: BadgeItem;
  onClose: () => void;
}

const BadgeShareSheet = ({ badge, onClose }: BadgeShareSheetProps) => {
  const { message: toastMessage, variant, showToast } = useToast();

  const handleShareResult = (result: ShareResult) => {
    if (result === "copied")
      showToast(BADGE_SHARE_MESSAGES.copySuccess, "info");
    if (result === "copy-failed") showToast(BADGE_SHARE_MESSAGES.copyFailure);
  };

  const share = async (
    run: (url: string, text: string) => Promise<ShareResult>,
  ) => {
    handleShareResult(await run(window.location.origin, badge.acquiredReason));
  };

  const save = async () => {
    const filename = `${badge.name}${badge.image.slice(badge.image.lastIndexOf("."))}`;
    if (!(await saveImage(badge.image, filename))) {
      showToast(BADGE_SHARE_MESSAGES.saveFailure);
    }
  };

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={BADGE_SHARE_MESSAGES.title}
      className="h-auto"
      headerClassName="pb-4"
      header={
        <>
          <IconButton
            label={BADGE_SHARE_MESSAGES.close}
            variant="float"
            className="absolute top-3.5 right-5 size-12"
            onClick={onClose}
          >
            <CloseIcon />
          </IconButton>
          <div className="flex flex-col items-center gap-3.75">
            <div className="flex size-30.5 items-center justify-center overflow-hidden rounded-md bg-gray-50">
              <Image
                src={badge.image}
                width={122}
                height={122}
                alt=""
                className="size-full"
              />
            </div>
            <p className="text-body-m leading-7.5 font-medium text-gray-700">
              {badge.name}
            </p>
          </div>
        </>
      }
      action={
        <Button
          size="m"
          className="mx-1.25 h-14.25 text-body-m"
          onClick={() => void share(shareOrCopy)}
        >
          {BADGE_SHARE_MESSAGES.confirm}
        </Button>
      }
    >
      <KakaoSdkScript />
      <ul
        aria-label={BADGE_SHARE_MESSAGES.targetsLabel}
        className="flex h-29.25 items-center justify-center gap-7.5 rounded-md bg-gray-50"
      >
        {SHARE_TARGETS.map(({ id, label, Icon, className, action }) => {
          const content = (
            <>
              <span className={cn(circleClassName, className)}>
                <Icon className="size-4.5" />
              </span>
              <span className={labelClassName}>{label}</span>
            </>
          );

          return (
            <li key={id}>
              {action.kind === "link" ? (
                <a
                  href={action.getHref(
                    window.location.origin,
                    badge.acquiredReason,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={targetClassName}
                >
                  {content}
                </a>
              ) : (
                <button
                  type="button"
                  className={targetClassName}
                  onClick={() =>
                    void (action.kind === "save" ? save() : share(action.run))
                  }
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <Toast message={toastMessage} variant={variant} />
    </BottomSheet>
  );
};

export default BadgeShareSheet;
