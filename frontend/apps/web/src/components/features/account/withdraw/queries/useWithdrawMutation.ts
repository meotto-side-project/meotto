import { useMutation } from "@tanstack/react-query";

import { isSessionEnded } from "@/lib/api/ApiError";
import { del } from "@/lib/api/client";
import { usePushTokenControl } from "@/lib/notification/pushTokenControlContext";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";

export const useWithdrawMutation = () => {
  const { pause, resume } = usePushTokenControl();

  return useMutation({
    // 토큰은 서버가 탈퇴 때 비우므로 해제하지 않는다. 성공한 뒤에도 등록을 막아 둬야, 완료 팝업이 떠 있는 동안
    // 앱으로 돌아왔을 때 C-1이 401을 받아 로그인 화면으로 넘어가지 않는다.
    mutationFn: async () => {
      await pause();
      await del<void>(ACCOUNT_ENDPOINTS.withdraw);
    },
    // mutate()에 넘긴 콜백은 호출한 컴포넌트가 unmount되면 실행되지 않으므로 여기에 둔다.
    onError: (error) => {
      if (!isSessionEnded(error)) resume();
    },
  });
};
