import { memberMutationKeys } from "@/lib/member/queryKeys";

export const settingsMutationKeys = {
  all: memberMutationKeys.settings,
  update: () => [...settingsMutationKeys.all, "update"] as const,
  sentPraiseVisibility: () =>
    [...settingsMutationKeys.all, "sent-praise-visibility"] as const,
};
