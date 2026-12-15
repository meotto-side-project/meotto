import { useQuery } from "@tanstack/react-query";

import { get } from "@/lib/api/client";

import { accountQueryKeys } from "../../constants/queryKeys";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import {
  type ShareLinkResponse,
  shareLinkResponseSchema,
} from "../../schemas/account";

const getShareLink = async (): Promise<ShareLinkResponse> => {
  const response = await get<unknown>(ACCOUNT_ENDPOINTS.shareLink);

  return shareLinkResponseSchema.parse(response);
};

export const useShareLinkQuery = () =>
  useQuery({
    queryKey: accountQueryKeys.shareLink(),
    queryFn: getShareLink,
  });
