import { type ComponentProps, type ComponentType } from "react";

import MoreIcon from "@/components/ui/Icon/MoreIcon";
import KakaoIcon from "@/components/ui/SocialIcon/KakaoIcon";
import NaverIcon from "@/components/ui/SocialIcon/NaverIcon";
import cn from "@/lib/helpers/cn";

import { SHARE_BOARD_MESSAGES } from "../../constants/messages";
import { shareToKakao } from "../../utils/kakaoSdk";
import { shareOrCopy, type ShareResult } from "../../utils/shareOrCopy";
import { getNaverShareUrl } from "../../utils/shareUrls";
import KakaoSdkScript from "../KakaoSdkScript/KakaoSdkScript";

type SnsShareAction =
  | { kind: "link"; getHref: (url: string) => string }
  | { kind: "button"; run: (url: string) => Promise<ShareResult> };

interface SnsShareTarget {
  id: string;
  label: string;
  Icon: ComponentType<ComponentProps<"svg">>;
  className: string;
  action: SnsShareAction;
}

// 공유 대상을 늘릴 때는 이 목록에 항목만 추가한다.
const SNS_SHARE_TARGETS: readonly SnsShareTarget[] = [
  {
    id: "kakao",
    label: SHARE_BOARD_MESSAGES.kakaoShareAriaLabel,
    Icon: KakaoIcon,
    className: "bg-kakao text-gray-900",
    // SDK가 준비되지 않았을 때는 더보기와 같은 공유 시트로 대신한다(shareToKakao 참고).
    action: { kind: "button", run: shareToKakao },
  },
  {
    id: "naver",
    label: SHARE_BOARD_MESSAGES.naverShareAriaLabel,
    Icon: NaverIcon,
    className: "bg-naver text-white",
    action: { kind: "link", getHref: getNaverShareUrl },
  },
  {
    id: "more",
    label: SHARE_BOARD_MESSAGES.moreShareAriaLabel,
    Icon: MoreIcon,
    className: "bg-white text-gray-900",
    action: { kind: "button", run: shareOrCopy },
  },
];

const circleClassName =
  "flex size-12 items-center justify-center rounded-full aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:cursor-not-allowed disabled:opacity-50";

interface SnsShareListProps extends Omit<ComponentProps<"ul">, "children"> {
  url: string | null;
  onShareResult: (result: ShareResult) => void;
}

const SnsShareList = ({
  url,
  onShareResult,
  className,
  ...props
}: SnsShareListProps) => {
  return (
    <>
      <KakaoSdkScript />
      <ul className={cn("flex items-center gap-1.75", className)} {...props}>
        {SNS_SHARE_TARGETS.map(({ id, label, Icon, className, action }) => {
          const icon = <Icon className="size-4.5" />;

          return (
            <li key={id}>
              {action.kind === "link" ? (
                <a
                  href={url ? action.getHref(url) : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  aria-disabled={url ? undefined : true}
                  className={cn(circleClassName, className)}
                >
                  {icon}
                </a>
              ) : (
                <button
                  type="button"
                  aria-label={label}
                  disabled={!url}
                  onClick={async () => {
                    if (!url) return;
                    onShareResult(await action.run(url));
                  }}
                  className={cn(circleClassName, className)}
                >
                  {icon}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
};

export default SnsShareList;
