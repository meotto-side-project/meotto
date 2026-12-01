import { useMutation, useQueryClient } from "@tanstack/react-query";

import { patch } from "@/lib/api/client";

import { accountQueryKeys } from "../../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import {
  type MemberResponse,
  type UpdateSettingsRequest,
  updateSettingsRequestSchema,
} from "../../schemas/account";
import { settingsMutationKeys } from "../constants/queryKeys";

export type SettingField = keyof UpdateSettingsRequest;

export interface UpdateSettingVariables {
  field: SettingField;
  value: boolean;
}

interface UpdateSettingContext {
  previousValue: MemberResponse[SettingField] | undefined;
}

const updateSetting = ({ field, value }: UpdateSettingVariables) =>
  patch<void>(
    ACCOUNT_ENDPOINTS.settings,
    updateSettingsRequestSchema.parse({ [field]: value }),
  );

const setField = (
  member: MemberResponse | undefined,
  field: SettingField,
  value: MemberResponse[SettingField],
): MemberResponse | undefined => member && { ...member, [field]: value };

export const useUpdateSettingsMutation = () => {
  const queryClient = useQueryClient();
  const meKey = accountQueryKeys.me();
  const mutationKey = settingsMutationKeys.update();

  return useMutation<void, Error, UpdateSettingVariables, UpdateSettingContext>(
    {
      mutationKey,
      mutationFn: updateSetting,
      onMutate: async ({ field, value }) => {
        await queryClient.cancelQueries({ queryKey: meKey });
        const previous = queryClient.getQueryData<MemberResponse>(meKey);
        queryClient.setQueryData<MemberResponse>(meKey, (member) =>
          setField(member, field, value),
        );

        return { previousValue: previous?.[field] };
      },
      onError: (_error, { field }, context) => {
        const previousValue = context?.previousValue;
        if (previousValue === undefined) return;
        // 다른 토글의 낙관적 값까지 덮지 않도록 바꾼 필드만 되돌린다.
        queryClient.setQueryData<MemberResponse>(meKey, (member) =>
          setField(member, field, previousValue),
        );
      },
      onSettled: () => {
        // 다른 설정 요청이 남아 있으면 재조회가 그 낙관적 값을 덮으므로 마지막 요청에서만 무효화한다.
        if (queryClient.isMutating({ mutationKey }) !== 1) return;

        return queryClient.invalidateQueries({ queryKey: meKey });
      },
    },
  );
};
