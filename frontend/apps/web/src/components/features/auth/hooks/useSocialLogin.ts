import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { getBaseUrl } from "@/lib/api/client";
import { isInNativeApp } from "@/lib/bridge/nativeEnvironment";
import { postToNative } from "@/lib/bridge/postToNative";
import type { SocialTokenResultPayload } from "@/lib/bridge/subscribeSocialTokenResult";
import { navigateTo } from "@/lib/helpers/navigateTo";

import { LOGIN_MESSAGES } from "../constants/messages";
import { AUTH_ROUTES } from "../constants/routes";
import { AUTH_ENDPOINTS } from "../constants/url";
import {
  type SocialLoginProvider,
  useSocialLoginMutation,
} from "../queries/useSocialLoginMutation";
import { requestSocialToken } from "../utils/requestSocialToken";

type LoginNotice = (typeof LOGIN_MESSAGES)[keyof typeof LOGIN_MESSAGES];

type UseSocialLoginOptions = {
  authError?: string;
};

export const useSocialLogin = ({ authError }: UseSocialLoginOptions = {}) => {
  const router = useRouter();
  const {
    mutate,
    reset,
    isPending: isLoggingIn,
    isError: isLoginError,
  } = useSocialLoginMutation();
  const [isWaitingToken, setIsWaitingToken] = useState(false);
  const [notice, setNotice] = useState<LoginNotice | null>(
    authError === "failed" ? LOGIN_MESSAGES.loginFailed : null,
  );
  // 상태 갱신은 다음 렌더까지 반영되지 않아 같은 틱의 연타를 막으려면 ref가 필요하다.
  const inFlightRef = useRef(false);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  // 소셜 로그인 페이지에서 뒤로가기로 돌아오면 브라우저가 이동 직전 상태(대기 중)를 그대로 복원한다.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted || requestRef.current) {
        return;
      }
      inFlightRef.current = false;
      setIsWaitingToken(false);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  const handleTokenResult = (
    provider: SocialLoginProvider,
    result: SocialTokenResultPayload,
  ) => {
    if (result.status !== "success") {
      inFlightRef.current = false;
      if (result.status !== "cancelled") {
        setNotice(LOGIN_MESSAGES.loginFailed);
      }
      return;
    }

    mutate(
      { provider, token: result.token },
      {
        onSuccess: ({ needsProfileSetup }) => {
          postToNative({ type: "AUTH_LOGIN_SUCCESS" });
          router.replace(
            needsProfileSetup ? AUTH_ROUTES.signup : AUTH_ROUTES.home,
          );
        },
        onSettled: () => {
          inFlightRef.current = false;
        },
      },
    );
  };

  const login = async (provider: SocialLoginProvider) => {
    if (inFlightRef.current) {
      return;
    }
    reset();

    if (!isInNativeApp()) {
      if (provider === "apple") {
        return;
      }
      inFlightRef.current = true;
      setNotice(null);
      setIsWaitingToken(true);
      navigateTo(`${getBaseUrl()}${AUTH_ENDPOINTS.socialAuthorize(provider)}`);
      return;
    }

    inFlightRef.current = true;
    setNotice(null);
    setIsWaitingToken(true);
    const controller = new AbortController();
    requestRef.current = controller;

    let result: SocialTokenResultPayload;
    try {
      result = await requestSocialToken(provider, controller.signal);
    } catch {
      return;
    }
    requestRef.current = null;
    setIsWaitingToken(false);
    handleTokenResult(provider, result);
  };

  const errorMessage =
    notice ?? (isLoginError ? LOGIN_MESSAGES.loginFailed : null);

  return {
    login,
    isPending: isWaitingToken || isLoggingIn,
    errorMessage,
  };
};
