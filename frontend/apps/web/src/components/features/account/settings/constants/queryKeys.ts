import { accountQueryKeys } from "../../constants/queryKeys";

export const settingsMutationKeys = {
  all: [...accountQueryKeys.all, "settings"] as const,
  update: () => [...settingsMutationKeys.all, "update"] as const,
  sentPraiseVisibility: () =>
    [...settingsMutationKeys.all, "sent-praise-visibility"] as const,
};
