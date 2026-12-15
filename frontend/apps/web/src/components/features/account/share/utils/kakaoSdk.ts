import { shareOrCopy, type ShareResult } from "./shareOrCopy";

export const KAKAO_SDK = {
  id: "kakao-js-sdk",
  src: "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js",
  integrity:
    "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj",
} as const;

interface KakaoSdk {
  init: (appKey: string) => void;
  isInitialized: () => boolean;
  Share: {
    sendScrap: (settings: { requestUrl: string }) => unknown;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

export const getKakaoJsKey = () => process.env.NEXT_PUBLIC_KAKAO_JS_KEY || null;

export const initKakao = (appKey: string) => {
  const kakao = window.Kakao;
  if (kakao && !kakao.isInitialized()) {
    kakao.init(appKey);
  }
};

const getReadyKakao = () => {
  if (typeof window === "undefined") return null;
  const kakao = window.Kakao;
  return kakao?.isInitialized() ? kakao : null;
};

// 키가 없거나 SDK를 아직 못 불러왔으면 더보기와 같은 공유 시트(없으면 링크 복사)로 대신한다.
// sendScrap의 반환값은 문서에 없어 기다리지 않는다.
export const shareToKakao = async (url: string): Promise<ShareResult> => {
  const kakao = getReadyKakao();
  if (kakao) {
    try {
      kakao.Share.sendScrap({ requestUrl: url });
      return "shared";
    } catch {
      // 아래 폴백으로 넘어간다.
    }
  }

  return shareOrCopy(url);
};
