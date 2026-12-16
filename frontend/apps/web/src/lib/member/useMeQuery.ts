import { useQuery, useQueryClient } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { memberMutationKeys, memberQueryKeys } from "./queryKeys";
import { memberResponseSchema } from "./schemas";
import { MEMBER_ENDPOINTS } from "./url";

// AuthGuard와 계정 화면이 같은 캐시를 구독한다. 같은 키에 옵션이 다른 observer가 붙으면
// 먼저 fetch를 시작한 observer의 옵션이 쓰여 순서에 따라 동작이 달라지므로 옵션은 모두 여기서 고정한다.
export const useMeQuery = () => {
  const queryClient = useQueryClient();
  // 설정 저장 중 자동 재조회는 저장 전 서버 값으로 낙관적 값을 덮는다.
  // 저장이 모두 끝나면 마지막 저장이 무효화해 다시 불러온다.
  const noSettingSaving = () =>
    queryClient.isMutating({ mutationKey: memberMutationKeys.settings }) === 0;

  return useQuery({
    queryKey: memberQueryKeys.me(),
    queryFn: async ({ signal }) =>
      memberResponseSchema.parse(
        await get<unknown>(MEMBER_ENDPOINTS.me, { signal }),
      ),
    // 실패하면 재시도 없이 바로 오류 화면과 다시 시도 버튼을 보여 준다.
    retry: false,
    refetchOnWindowFocus: noSettingSaving,
    refetchOnReconnect: noSettingSaving,
    refetchOnMount: noSettingSaving,
  });
};
