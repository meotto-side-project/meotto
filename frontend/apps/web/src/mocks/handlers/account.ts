import { http, HttpResponse } from "msw";

import { ACCOUNT_ERROR_NAMES } from "@/components/features/account/constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";
import { nicknameSchema } from "@/components/features/account/schemas/account";

import { apiUrl } from "../apiUrl";
import { updateMockMember } from "../data/memberState";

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
  http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async ({ request }) => {
    const body: unknown = await request.json();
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
];
