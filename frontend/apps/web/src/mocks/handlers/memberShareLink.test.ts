import { expect, test } from "vitest";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import { shareLinkResponseSchema } from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";
import { MEMBER_SHARE_LINK_MOCK_URL } from "./memberShareLink";

test("GET /me/share-link는 C-6 응답 형태({ url })로 200을 돌려준다", async () => {
  const response = await fetch(apiUrl(ACCOUNT_ENDPOINTS.shareLink));
  const body: unknown = await response.json();

  expect(response.status).toBe(200);
  expect(shareLinkResponseSchema.strict().parse(body)).toEqual({
    url: MEMBER_SHARE_LINK_MOCK_URL,
  });
});
