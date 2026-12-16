"use client";

import Logo from "@/components/ui/Logo/Logo";
import TomatoSymbol from "@/components/ui/TomatoSymbol/TomatoSymbol";

import { useIsAppleLoginAvailable } from "../hooks/useIsAppleLoginAvailable";
import { useSocialLogin } from "../hooks/useSocialLogin";
import SocialLoginButton from "./SocialLoginButton";

type LoginScreenProps = {
  authError?: string;
};

const LoginScreen = ({ authError }: LoginScreenProps) => {
  const { login, isPending, errorMessage } = useSocialLogin({ authError });
  const isAppleAvailable = useIsAppleLoginAvailable();

  return (
    <main className="flex min-h-dvh flex-col bg-gray-50 px-6.75 pt-[max(env(safe-area-inset-top),0px)] pb-[max(env(safe-area-inset-bottom),2rem)]">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <TomatoSymbol className="w-24" />
        <Logo className="w-47 text-logo-red" />
      </div>
      <div className="flex flex-col gap-2.5">
        {errorMessage && (
          <p role="alert" className="text-center text-body-s text-danger">
            {errorMessage}
          </p>
        )}
        <SocialLoginButton
          provider="kakao"
          disabled={isPending}
          onClick={() => void login("kakao")}
        />
        <SocialLoginButton
          provider="naver"
          disabled={isPending}
          onClick={() => void login("naver")}
        />
        {isAppleAvailable && (
          <SocialLoginButton
            provider="apple"
            disabled={isPending}
            onClick={() => void login("apple")}
          />
        )}
      </div>
    </main>
  );
};

export default LoginScreen;
