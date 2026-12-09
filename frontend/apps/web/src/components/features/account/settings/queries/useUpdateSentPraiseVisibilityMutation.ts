import { patch } from "@/lib/api/client";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import {
  type SentPraiseVisibility,
  updateSentPraiseVisibilityRequestSchema,
} from "../../schemas/account";
import { settingsMutationKeys } from "../constants/queryKeys";
import { useOptimisticSettingMutation } from "./useOptimisticSettingMutation";

const updateSentPraiseVisibility = (visibility: SentPraiseVisibility) =>
  patch<void>(
    ACCOUNT_ENDPOINTS.sentPraiseVisibility,
    updateSentPraiseVisibilityRequestSchema.parse({ visibility }),
  );

export const useUpdateSentPraiseVisibilityMutation = () =>
  useOptimisticSettingMutation<SentPraiseVisibility>({
    mutationKey: settingsMutationKeys.sentPraiseVisibility(),
    mutationFn: updateSentPraiseVisibility,
    toChange: (visibility) => ({
      field: "sentPraiseVisibility",
      value: visibility,
    }),
  });
