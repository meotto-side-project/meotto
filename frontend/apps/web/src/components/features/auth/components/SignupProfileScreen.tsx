"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { ApiError } from "@/lib/api/ApiError";

import { AUTH_ROUTES } from "../constants/routes";
import { useHandleSuggestionQuery } from "../queries/useHandleSuggestionQuery";
import { useMeQuery } from "../queries/useMeQuery";
import LoadErrorScreen from "./LoadErrorScreen/LoadErrorScreen";
import SignupProfileForm from "./SignupProfileForm";

const SignupProfileScreen = () => {
  const router = useRouter();
  const me = useMeQuery();
  const needsSetup = me.data !== undefined && !me.data.profileCompleted;
  const suggestion = useHandleSuggestionQuery(needsSetup);

  const unauthorized = me.error instanceof ApiError && me.error.status === 401;
  const alreadyCompleted = me.data?.profileCompleted === true;

  useEffect(() => {
    if (unauthorized) {
      router.replace(AUTH_ROUTES.login);
    } else if (alreadyCompleted) {
      router.replace(AUTH_ROUTES.home);
    }
  }, [unauthorized, alreadyCompleted, router]);

  if (me.isError && !me.data && !unauthorized) {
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
