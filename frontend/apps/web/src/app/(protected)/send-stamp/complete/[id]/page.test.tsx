import { expect, test } from "vitest";

import SendStampCompletePage from "./page";

test("회원용 전달 완료 화면으로 구분해 넘기고 확인 경로는 회원 홈이다", async () => {
  const element = await SendStampCompletePage({
    params: Promise.resolve({ id: "7" }),
  });

  expect(element.props).toEqual({
    stampId: "7",
    sender: "member",
    homePath: "/",
  });
});
