import {
  type MutationKey,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { accountQueryKeys } from "../../constants/queryKeys";
import type { MemberResponse } from "../../schemas/account";
import { settingsMutationKeys } from "../constants/queryKeys";

type MemberSettingKey =
  "notificationEnabled" | "boardPublic" | "sentPraiseVisibility";

export type MemberSettingChange = {
  [K in MemberSettingKey]: {
    field: K;
    value: NonNullable<MemberResponse[K]>;
  };
}[MemberSettingKey];

interface OptimisticSettingContext {
  field: MemberSettingKey;
  previousValue: MemberResponse[MemberSettingKey] | undefined;
}

interface OptimisticSettingOptions<TVariables> {
  mutationKey: MutationKey;
  mutationFn: (variables: TVariables) => Promise<void>;
  toChange: (variables: TVariables) => MemberSettingChange;
}

const setField = (
  member: MemberResponse | undefined,
  field: MemberSettingKey,
  value: MemberResponse[MemberSettingKey],
): MemberResponse | undefined => member && { ...member, [field]: value };

export const useOptimisticSettingMutation = <TVariables>({
  mutationKey,
  mutationFn,
  toChange,
}: OptimisticSettingOptions<TVariables>) => {
  const queryClient = useQueryClient();
  const meKey = accountQueryKeys.me();

  return useMutation<void, Error, TVariables, OptimisticSettingContext>({
    mutationKey,
    mutationFn,
    onMutate: async (variables) => {
      const { field, value } = toChange(variables);
      await queryClient.cancelQueries({ queryKey: meKey });
      const previous = queryClient.getQueryData<MemberResponse>(meKey);
      queryClient.setQueryData<MemberResponse>(meKey, (member) =>
        setField(member, field, value),
      );

      return { field, previousValue: previous?.[field] };
    },
    onError: (_error, _variables, context) => {
      const previousValue = context?.previousValue;
      if (!context || previousValue === undefined) return;
      // 다른 설정의 낙관적 값까지 덮지 않도록 바꾼 필드만 되돌린다.
      queryClient.setQueryData<MemberResponse>(meKey, (member) =>
        setField(member, context.field, previousValue),
      );
    },
    onSettled: () => {
      // 다른 설정 요청이 남아 있으면 재조회가 그 낙관적 값을 덮으므로 마지막 요청에서만 무효화한다.
      if (
        queryClient.isMutating({ mutationKey: settingsMutationKeys.all }) !== 1
      ) {
        return;
      }

      return queryClient.invalidateQueries({ queryKey: meKey });
    },
  });
};
