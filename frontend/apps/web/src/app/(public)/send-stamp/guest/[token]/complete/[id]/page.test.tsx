import { expect, test } from "vitest";

import GuestSendStampCompletePage from "./page";

test("비회원용 전달 완료 화면으로 구분해 넘기고 확인 경로는 비회원 홈이다", async () => {
  const element = await GuestSendStampCompletePage({
    params: Promise.resolve({ token: "token-1", id: "7" }),
  });

  expect(element.props).toEqual({
    stampId: "7",
    sender: "guest",
    homePath: "/send/token-1/done",
  });
});
