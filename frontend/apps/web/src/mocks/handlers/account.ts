import { http, HttpResponse } from "msw";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import {
  nicknameSchema,
  updateSentPraiseVisibilityRequestSchema,
  updateSettingsRequestSchema,
} from "@/components/features/account/schemas/account";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";

import { apiUrl } from "../apiUrl";
import {
  getMockMember,
  resetMockMember,
  updateMockMember,
} from "../data/memberState";

// 회원 상태는 가입 완료(auth 핸들러)와 같이 쓰도록 data/memberState 하나에 둔다.
// 테스트는 setup.ts에서 매번 초기화하고, 기존 테스트가 부르는 이 함수도 같은 상태를 초기화한다.
export const resetAccountMockState = resetMockMember;

const readJson = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
};

const invalidNickname = () =>
  HttpResponse.json(
    {
      name: ACCOUNT_ERROR_NAMES.invalidNickname,
      message: "이름 형식이 올바르지 않습니다.",
    },
    { status: 400 },
  );

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const accountHandlers = [
  http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
    HttpResponse.json(getMockMember()),
  ),
  http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async ({ request }) => {
    const body = await readJson(request);
    if (!isRecord(body)) {
      return invalidNickname();
    }
    const { nickname, profileImageUrl } = body;
    if (nickname !== undefined && !nicknameSchema.safeParse(nickname).success) {
      return invalidNickname();
    }
    updateMockMember({
      ...(typeof nickname === "string" ? { nickname } : {}),
      ...(typeof profileImageUrl === "string" ? { profileImageUrl } : {}),
    });
    return new HttpResponse(null, { status: 204 });
  }),
  http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
    const parsed = updateSettingsRequestSchema.safeParse(
      await readJson(request),
    );
    if (parsed.success) {
      updateMockMember(parsed.data);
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

      updateMockMember({ sentPraiseVisibility: parsed.data.visibility });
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
