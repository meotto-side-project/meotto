import { http, HttpResponse } from "msw";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import type { ShareLinkResponse } from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";
import { SHARE_LINK_MOCK_TOKENS } from "./shareLink";

export const MEMBER_SHARE_LINK_MOCK_URL = `https://meotto.io.kr/s/${SHARE_LINK_MOCK_TOKENS.valid}`;

export const memberShareLinkHandlers = [
  http.get(apiUrl(ACCOUNT_ENDPOINTS.shareLink), () =>
    HttpResponse.json<ShareLinkResponse>({ url: MEMBER_SHARE_LINK_MOCK_URL }),
  ),
];
