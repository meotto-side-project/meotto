"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { isSessionEnded } from "@/lib/api/ApiError";

import { AUTH_ROUTES } from "../../constants/routes";
import { useMeQuery } from "../../queries/useMeQuery";
import LoadErrorScreen from "../LoadErrorScreen/LoadErrorScreen";

interface AuthGuardProps {
  children: ReactNode;
}

const AuthGuard = ({ children }: AuthGuardProps) => {
  const router = useRouter();
  const me = useMeQuery();
  // 가입 직후에는 캐시에 가입 전 정보가 남아 있으므로 다시 불러온 결과로만 판단한다.
  const needsProfileSetup =
    me.data?.profileCompleted === false && !me.isFetching;

  useEffect(() => {
    if (needsProfileSetup) router.replace(AUTH_ROUTES.signup);
  }, [needsProfileSetup, router]);

  if (me.data) return me.data.profileCompleted ? children : null;

  // 세션 종료는 Providers의 전역 처리가 로그인 화면으로 보내므로 여기서는 보호 내용만 숨긴다.
  if (me.isError && !isSessionEnded(me.error)) {
    return <LoadErrorScreen onRetry={() => void me.refetch()} />;
  }

  return null;
};

export default AuthGuard;
