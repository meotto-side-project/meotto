import { beforeEach, describe, expect, test } from "vitest";

import { STAMP_ERROR_NAMES } from "@/components/features/send-stamp/constants/errorNames";
import { STAMP_ENDPOINTS } from "@/components/features/send-stamp/constants/url";
import { sendStampResponseSchema } from "@/components/features/send-stamp/schemas/stamp";
import { SHARE_LINK_ERROR_NAMES } from "@/components/features/share-link/constants/errorNames";

import { apiUrl } from "../apiUrl";
import { resetFriendsMockState } from "./friends";
import { SHARE_LINK_MOCK_TOKENS } from "./shareLink";
import { resetStampMockState } from "./stamp";

const send = async (body: unknown) => {
  const response = await fetch(apiUrl(STAMP_ENDPOINTS.send), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
};

beforeEach(() => {
  resetStampMockState();
  resetFriendsMockState();
});

describe("POST /api/stamps (C-1)", () => {
  test("친구에게 보내면 201과 { id, createdAt }을 준다", async () => {
    const { status, body } = await send({
      receiverId: 3,
      keywords: ["다정해요"],
      message: "고마워요",
    });

    expect(status).toBe(201);
    expect(sendStampResponseSchema.strict().parse(body)).toEqual(body);
  });

  test("id는 보낼 때마다 늘어난다", async () => {
    const first = await send({ receiverId: 3, keywords: ["다정해요"] });
    const second = await send({ receiverId: 2, keywords: ["다정해요"] });

    expect([first.body.id, second.body.id]).toEqual([1, 2]);
  });

  test("비회원은 유효한 공유 링크 토큰으로 보낸다", async () => {
    const { status } = await send({
      shareLinkToken: SHARE_LINK_MOCK_TOKENS.valid,
      keywords: [],
      message: "응원해요",
    });

    expect(status).toBe(201);
  });

  test("키워드 없이 메시지만 있어도 보낸다", async () => {
    const { status } = await send({
      receiverId: 3,
      keywords: [],
      message: "굿",
    });

    expect(status).toBe(201);
  });

  test("receiverId와 shareLinkToken이 둘 다 있거나 둘 다 없으면 INVALID_SENDER_CONTEXT 400", async () => {
    const both = await send({
      receiverId: 3,
      shareLinkToken: SHARE_LINK_MOCK_TOKENS.valid,
      keywords: ["다정해요"],
    });
    const neither = await send({ keywords: ["다정해요"] });

    expect(both).toMatchObject({
      status: 400,
      body: { name: STAMP_ERROR_NAMES.invalidSenderContext },
    });
    expect(neither).toMatchObject({
      status: 400,
      body: { name: STAMP_ERROR_NAMES.invalidSenderContext },
    });
  });

  test("친구가 아니거나 본인이면 FRIEND_NOT_FOUND 404", async () => {
    const stranger = await send({ receiverId: 4, keywords: ["다정해요"] });
    const unknown = await send({ receiverId: 999, keywords: ["다정해요"] });

    expect(stranger).toMatchObject({
      status: 404,
      body: { name: STAMP_ERROR_NAMES.friendNotFound },
    });
    expect(unknown.status).toBe(404);
  });

  test("공유 링크 토큰이 없으면 SHARE_LINK_NOT_FOUND 404, 탈퇴한 회원이면 SHARE_LINK_INVALID 410", async () => {
    const notFound = await send({
      shareLinkToken: "nope",
      keywords: ["다정해요"],
    });
    const withdrawn = await send({
      shareLinkToken: SHARE_LINK_MOCK_TOKENS.withdrawn,
      keywords: ["다정해요"],
    });

    expect(notFound).toMatchObject({
      status: 404,
      body: { name: SHARE_LINK_ERROR_NAMES.notFound },
    });
    expect(withdrawn).toMatchObject({
      status: 410,
      body: { name: SHARE_LINK_ERROR_NAMES.invalid },
    });
  });

  test("키워드 0개에 메시지가 없거나 공백뿐이면 EMPTY_CONTENT 400", async () => {
    const noMessage = await send({ receiverId: 3, keywords: [] });
    const blank = await send({ receiverId: 3, keywords: [], message: "  \n " });

    expect(noMessage).toMatchObject({
      status: 400,
      body: { name: STAMP_ERROR_NAMES.emptyContent },
    });
    expect(blank.body.name).toBe(STAMP_ERROR_NAMES.emptyContent);
  });

  test("receiverId가 null이어도 값을 보낸 것으로 보고 INVALID_SENDER_CONTEXT 400", async () => {
    const { status, body } = await send({
      receiverId: null,
      shareLinkToken: SHARE_LINK_MOCK_TOKENS.valid,
      keywords: ["다정해요"],
    });

    expect(status).toBe(400);
    expect(body.name).toBe(STAMP_ERROR_NAMES.invalidSenderContext);
  });

  test("같은 키워드를 중복해서 보내면 VALIDATION_ERROR 400", async () => {
    const { status, body } = await send({
      receiverId: 3,
      keywords: ["다정해요", "다정해요"],
    });

    expect(status).toBe(400);
    expect(body.name).toBe("VALIDATION_ERROR");
  });

  test("createdAt은 오프셋(Z) 없는 LocalDateTime 형식이다", async () => {
    const { body } = await send({ receiverId: 3, keywords: ["다정해요"] });

    expect(body.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T[\d:.]+$/);
  });

  test("고정 10종 밖의 키워드는 INVALID_KEYWORD 400", async () => {
    const { status, body } = await send({
      receiverId: 3,
      keywords: ["없는 키워드"],
    });

    expect(status).toBe(400);
    expect(body.name).toBe(STAMP_ERROR_NAMES.invalidKeyword);
  });

  test("키워드가 11개 이상이면 VALIDATION_ERROR 400", async () => {
    const { status, body } = await send({
      receiverId: 3,
      keywords: Array.from({ length: 11 }, () => "다정해요"),
    });

    expect(status).toBe(400);
    expect(body.name).toBe("VALIDATION_ERROR");
  });

  test("본문을 읽을 수 없으면 INVALID_REQUEST_BODY 400", async () => {
    const { status, body } = await send("not json");

    expect(status).toBe(400);
    expect(body.name).toBe("INVALID_REQUEST_BODY");
  });
});
