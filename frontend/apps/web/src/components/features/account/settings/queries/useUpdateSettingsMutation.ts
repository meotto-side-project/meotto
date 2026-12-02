import { patch } from "@/lib/api/client";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import {
  type UpdateSettingsRequest,
  updateSettingsRequestSchema,
} from "../../schemas/account";
import { settingsMutationKeys } from "../constants/queryKeys";
import { useOptimisticSettingMutation } from "./useOptimisticSettingMutation";

export type SettingField = keyof UpdateSettingsRequest;

export interface UpdateSettingVariables {
  field: SettingField;
  value: boolean;
}

const updateSetting = ({ field, value }: UpdateSettingVariables) =>
  patch<void>(
    ACCOUNT_ENDPOINTS.settings,
    updateSettingsRequestSchema.parse({ [field]: value }),
  );

export const useUpdateSettingsMutation = () =>
  useOptimisticSettingMutation<UpdateSettingVariables>({
    mutationKey: settingsMutationKeys.update(),
    mutationFn: updateSetting,
    toChange: (variables) => variables,
  });
