"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { isSessionEnded } from "@/lib/api/ApiError";
import { useMeQuery } from "@/lib/member/useMeQuery";

import { AUTH_ROUTES } from "../constants/routes";
import { useHandleSuggestionQuery } from "../queries/useHandleSuggestionQuery";
import LoadErrorScreen from "./LoadErrorScreen/LoadErrorScreen";
import SignupProfileForm from "./SignupProfileForm";

const SignupProfileScreen = () => {
  const router = useRouter();
  const me = useMeQuery();
  const needsSetup = me.data !== undefined && !me.data.profileCompleted;
  const suggestion = useHandleSuggestionQuery(needsSetup);

  const alreadyCompleted = me.data?.profileCompleted === true;

  useEffect(() => {
    if (alreadyCompleted) router.replace(AUTH_ROUTES.home);
  }, [alreadyCompleted, router]);

  // 세션 종료는 Providers의 전역 처리가 로그인 화면으로 보내므로 여기서는 오류 화면만 막는다.
  if (me.isError && !me.data && !isSessionEnded(me.error)) {
    return <LoadErrorScreen onRetry={() => void me.refetch()} />;
  }

  if (!me.data || me.data.profileCompleted || suggestion.isPending) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-dvh items-center justify-center bg-white"
      >
        <p className="text-body-m text-gray-300">불러오는 중…</p>
      </main>
    );
  }

  return (
    <SignupProfileForm
      initialHandle={suggestion.data?.handle ?? ""}
      initialProfileImageUrl={me.data.profileImageUrl}
    />
  );
};

export default SignupProfileScreen;
