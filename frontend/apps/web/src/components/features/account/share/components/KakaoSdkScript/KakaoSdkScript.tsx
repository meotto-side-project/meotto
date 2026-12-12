"use client";

import Script from "next/script";

import { getKakaoJsKey, initKakao, KAKAO_SDK } from "../../utils/kakaoSdk";

// next/script는 같은 id의 스크립트를 한 번만 불러오고, onReady는 다시 마운트될 때도 불리므로
// initKakao가 이미 초기화됐는지 확인해 중복 init을 막는다.
const KakaoSdkScript = () => {
  const appKey = getKakaoJsKey();
  if (!appKey) return null;

  return (
    <Script
      id={KAKAO_SDK.id}
      src={KAKAO_SDK.src}
      integrity={KAKAO_SDK.integrity}
      crossOrigin="anonymous"
      strategy="afterInteractive"
      onReady={() => initKakao(appKey)}
    />
  );
};

export default KakaoSdkScript;
