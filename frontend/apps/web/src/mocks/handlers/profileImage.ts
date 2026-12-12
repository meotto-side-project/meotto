import { http, HttpResponse } from "msw";

import {
  PROFILE_IMAGE_ENDPOINT,
  PROFILE_IMAGE_ERROR_NAMES,
} from "@/lib/profileImage/uploadProfileImage";

import { apiUrl } from "../apiUrl";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const profileImageHandlers = [
  http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), async ({ request }) => {
    const file = (await request.formData()).get("file");
    // 테스트 환경(jsdom)의 Blob과 Node의 File은 생성자가 달라 instanceof를 쓰지 않는다.
    if (
      file === null ||
      typeof file === "string" ||
      file.size === 0 ||
      file.size > MAX_IMAGE_BYTES
    ) {
      return HttpResponse.json(
        {
          name: PROFILE_IMAGE_ERROR_NAMES.invalidImage,
          message: "이미지를 올릴 수 없습니다.",
        },
        { status: 400 },
      );
    }
    return HttpResponse.json(
      { imageUrl: "https://images.meotto.test/profile/mock.jpg" },
      { status: 201 },
    );
  }),
];
