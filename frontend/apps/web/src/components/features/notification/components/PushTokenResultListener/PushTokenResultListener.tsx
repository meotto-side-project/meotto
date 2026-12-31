"use client";

import { useEffect } from "react";

import { postToNative } from "@/lib/bridge/postToNative";

import { listenPushTokenResult } from "../../utils/pushTokenStore";

const PushTokenResultListener = () => {
  // 앱은 첫 결과를 페이지 로드 직후에 보내 하이드레이션 전이면 놓칠 수 있다. 구독을 켠 뒤 다시 요청한다.
  useEffect(() => {
    const stopListening = listenPushTokenResult();
    postToNative({ type: "REQUEST_PUSH_TOKEN" });
    return stopListening;
  }, []);

  return null;
};

export default PushTokenResultListener;
