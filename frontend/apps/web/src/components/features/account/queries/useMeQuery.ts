import { useQuery, useQueryClient } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { accountQueryKeys } from "../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../constants/url";
import { type MemberResponse, memberResponseSchema } from "../schemas/account";
import { settingsMutationKeys } from "../settings/constants/queryKeys";

const getMe = async (): Promise<MemberResponse> => {
  const response = await get<unknown>(ACCOUNT_ENDPOINTS.me);

  return memberResponseSchema.parse(response);
};

export const useMeQuery = () => {
  const queryClient = useQueryClient();
  // 설정 저장 중 자동 재조회는 저장 전 서버 값으로 낙관적 값을 덮는다.
  // 저장이 모두 끝나면 마지막 저장이 무효화해 다시 불러온다.
  const noSettingSaving = () =>
    queryClient.isMutating({ mutationKey: settingsMutationKeys.all }) === 0;

  return useQuery({
    queryKey: accountQueryKeys.me(),
    queryFn: getMe,
    refetchOnWindowFocus: noSettingSaving,
    refetchOnReconnect: noSettingSaving,
    refetchOnMount: noSettingSaving,
  });
};
