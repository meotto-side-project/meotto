import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { isSessionEnded } from "@/lib/api/ApiError";
import { AUTH_PATHS } from "@/lib/api/authPaths";
import { apiUrl } from "@/mocks/apiUrl";
import { server } from "@/mocks/server";

import {
  PROFILE_IMAGE_ENDPOINT,
  profileImageResponseSchema,
  uploadProfileImage,
} from "./uploadProfileImage";

const IMAGE_URL = "https://images.meotto.test/profile/new.jpg";

const invalidToken = () =>
  HttpResponse.json(
    { name: "INVALID_TOKEN", message: "유효하지 않은 토큰입니다." },
    { status: 401 },
  );

type Counter = { upload: number; reissue: number };

function expiredUntilReissued(
  reissueResponse: () => Response = () =>
    new HttpResponse(null, { status: 204 }),
): Counter {
  const counter: Counter = { upload: 0, reissue: 0 };
  let reissued = false;
  server.use(
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), () => {
      counter.upload += 1;
      return reissued
        ? HttpResponse.json({ imageUrl: IMAGE_URL }, { status: 201 })
        : invalidToken();
    }),
    http.post(apiUrl(AUTH_PATHS.reissue), () => {
      counter.reissue += 1;
      const response = reissueResponse();
      reissued = response.ok;
      return response;
    }),
  );
  return counter;
}

const imageFile = () =>
  new File(["image"], "profile.jpg", { type: "image/jpeg" });

describe("profileImageResponseSchema", () => {
  it("imageUrl이 없으면 실패한다", () => {
    expect(profileImageResponseSchema.safeParse({}).success).toBe(false);
  });
});

describe("uploadProfileImage 토큰 재발급", () => {
  it("401이면 재발급 후 한 번 다시 올려 결과를 돌려준다", async () => {
    const counter = expiredUntilReissued();

    await expect(uploadProfileImage(imageFile())).resolves.toEqual({
      imageUrl: IMAGE_URL,
    });
    expect(counter).toEqual({ upload: 2, reissue: 1 });
  });

  it("재발급이 4xx로 실패하면 다시 올리지 않고 세션 종료 오류를 던진다", async () => {
    const counter = expiredUntilReissued(() =>
      HttpResponse.json(
        { name: "INVALID_REFRESH_TOKEN", message: "INVALID_REFRESH_TOKEN" },
        { status: 401 },
      ),
    );

    const error = await uploadProfileImage(imageFile()).catch(
      (e: unknown) => e,
    );

    expect(isSessionEnded(error)).toBe(true);
    expect(error).toMatchObject({ status: 401, code: "INVALID_TOKEN" });
    expect(counter).toEqual({ upload: 1, reissue: 1 });
  });
});
