import { http, HttpResponse } from "msw";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import {
  type MemberResponse,
  updateSentPraiseVisibilityRequestSchema,
  updateSettingsRequestSchema,
} from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";

// 가입 프로필 화면(auth)도 이 GET /me 응답을 쓰므로 가입 직후 회원을 기본값으로 둔다.
const initialMe = (): MemberResponse => ({
  id: 1,
  nickname: "토마토",
  handle: null,
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: false,
});

let me = initialMe();

// PATCH 결과를 이후 GET에 반영하려고 메모리 상태를 둔다. 테스트는 beforeEach에서 초기화한다.
export const resetAccountMockState = () => {
  me = initialMe();
};

const readJson = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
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
  http.patch(
    apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
    async ({ request }) => {
      const parsed = updateSentPraiseVisibilityRequestSchema.safeParse(
        await readJson(request),
      );
      if (!parsed.success) {
        return HttpResponse.json(
          {
            name: ACCOUNT_ERROR_NAMES.invalidVisibility,
            message: "보낸 칭찬 공개 범위가 올바르지 않습니다.",
          },
          { status: 400 },
        );
      }

      me = { ...me, sentPraiseVisibility: parsed.data.visibility };
      return new HttpResponse(null, { status: 204 });
    },
  ),
  http.post(
    apiUrl(ACCOUNT_ENDPOINTS.logout),
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.delete(
    apiUrl(ACCOUNT_ENDPOINTS.withdraw),
    () => new HttpResponse(null, { status: 204 }),
  ),
];
