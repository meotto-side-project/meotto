import { http, HttpResponse } from "msw";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import {
  type MemberResponse,
  updateSettingsRequestSchema,
} from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";

const initialMe = (): MemberResponse => ({
  id: 1,
  nickname: "멋토",
  handle: "meotto",
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
});

let me = initialMe();

// PATCH 결과를 이후 GET에 반영하려고 메모리 상태를 둔다. 테스트는 beforeEach에서 초기화한다.
export const resetAccountMockState = () => {
  me = initialMe();
};

export const accountHandlers = [
  http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () => HttpResponse.json(me)),
  http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
    const parsed = updateSettingsRequestSchema.safeParse(await request.json());
    if (parsed.success) {
      me = { ...me, ...parsed.data };
    }

    return new HttpResponse(null, { status: 204 });
  }),
];
