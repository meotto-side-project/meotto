import { useMutation } from "@tanstack/react-query";

import { isSessionEnded } from "@/lib/api/ApiError";
import { post } from "@/lib/api/client";
import { useEndSession } from "@/lib/auth/sessionEndContext";
import { usePushTokenControl } from "@/lib/notification/pushTokenControlContext";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";

export const useLogoutMutation = () => {
  const endSession = useEndSession();
  const { release, resume } = usePushTokenControl();

  return useMutation({
    mutationKey: accountQueryKeys.logout(),
    // 로그아웃하면 쿠키가 사라져 토큰 해제가 401이 되므로 먼저 해제한다.
    mutationFn: async () => {
      await release();
      await post<void>(ACCOUNT_ENDPOINTS.logout);
    },
    // mutate()에 넘긴 콜백은 호출한 컴포넌트가 unmount되면 실행되지 않는다. 요청 중 시트가 닫혀도
    // 서버에서 끝난 로그아웃을 화면에 반영하도록 mutation 수준 콜백에 둔다.
    onSuccess: endSession,
    onError: (error) => {
      if (!isSessionEnded(error)) resume();
    },
  });
};
