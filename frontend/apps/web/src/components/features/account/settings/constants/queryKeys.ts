import { accountQueryKeys } from "../../constants/queryKeys";

export const settingsMutationKeys = {
  all: [...accountQueryKeys.all, "settings"] as const,
  update: () => [...settingsMutationKeys.all, "update"] as const,
};
