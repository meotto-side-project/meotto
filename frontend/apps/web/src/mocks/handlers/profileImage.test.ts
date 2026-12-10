import { File as NodeFile } from "node:buffer";

import { expect, test } from "vitest";

import {
  PROFILE_IMAGE_ENDPOINT,
  PROFILE_IMAGE_ERROR_NAMES,
} from "@/lib/profileImage/uploadProfileImage";

import { apiUrl } from "../apiUrl";

// jsdom의 FormData·File은 Node fetch가 multipart로 직렬화하지 못한다.
// Response로 얻은 Node(undici) FormData와 node:buffer File을 쓴다.
const uploadImage = async (file?: File) => {
  const body = await new Response(new URLSearchParams()).formData();
  if (file) {
    body.append("file", file);
  }
  return fetch(apiUrl(PROFILE_IMAGE_ENDPOINT), { method: "POST", body });
};

test("사진을 올리면 imageUrl과 201을 돌려준다", async () => {
  const response = await uploadImage(
    new NodeFile(["x"], "a.jpg", { type: "image/jpeg" }) as unknown as File,
  );

  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({
    imageUrl: "https://images.meotto.test/profile/mock.jpg",
  });
});

test("파일이 없거나 비어 있으면 INVALID_IMAGE 400을 돌려준다", async () => {
  const missing = await uploadImage();
  const empty = await uploadImage(new NodeFile([], "a.jpg") as unknown as File);

  for (const response of [missing, empty]) {
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      name: PROFILE_IMAGE_ERROR_NAMES.invalidImage,
    });
  }
});
