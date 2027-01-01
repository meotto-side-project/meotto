"use client";

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useState } from "react";

import { AUTH_ROUTES } from "@/components/features/auth/constants/routes";
import PushTokenControlProvider from "@/components/features/notification/components/PushTokenControlProvider/PushTokenControlProvider";
import PushTokenResultListener from "@/components/features/notification/components/PushTokenResultListener/PushTokenResultListener";
import { isSessionEnded } from "@/lib/api/ApiError";
import { createSessionEndHandler } from "@/lib/auth/createSessionEndHandler";
import { SessionEndContext } from "@/lib/auth/sessionEndContext";

const MAX_QUERY_RETRIES = 3;

const createClients = (replace: (path: string) => void) => {
  const sessionEnd = createSessionEndHandler({
    loginPath: AUTH_ROUTES.login,
    getPathname: () => window.location.pathname,
    replace,
    clearCache: () => queryClient.clear(),
  });

  const onError = (error: unknown) => {
    if (isSessionEnded(error)) sessionEnd.endSession();
  };

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          !isSessionEnded(error) && failureCount < MAX_QUERY_RETRIES,
      },
    },
  });

  return { queryClient, sessionEnd };
};

const PathnameChangeListener = ({ onChange }: { onChange: () => void }) => {
  const pathname = usePathname();

  useEffect(() => {
    onChange();
  }, [pathname, onChange]);

  return null;
};

const Providers = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const [{ queryClient, sessionEnd }] = useState(() =>
    createClients((path) => router.replace(path)),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <PushTokenResultListener />
      <SessionEndContext value={sessionEnd.endSession}>
        <PushTokenControlProvider>{children}</PushTokenControlProvider>
      </SessionEndContext>
      {/* cacheComponents에서 usePathname은 동적 경로 프리렌더 중 suspend하므로 children을 막지 않게 따로 감싼다. */}
      <Suspense fallback={null}>
        <PathnameChangeListener onChange={sessionEnd.onNavigated} />
      </Suspense>
    </QueryClientProvider>
  );
};

export default Providers;
