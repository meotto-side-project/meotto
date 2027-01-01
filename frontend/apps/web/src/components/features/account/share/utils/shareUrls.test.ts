import { expect, it } from "vitest";

import { getNaverShareUrl } from "./shareUrls";

it("title이 있으면 쿼리에 인코딩해서 붙인다", () => {
  expect(getNaverShareUrl("https://a.test", "문구 & 1")).toBe(
    `https://share.naver.com/web/shareView?url=${encodeURIComponent("https://a.test")}&title=${encodeURIComponent("문구 & 1")}`,
  );
});

it("title이 없으면 url만 붙인다", () => {
  expect(getNaverShareUrl("https://a.test")).toBe(
    `https://share.naver.com/web/shareView?url=${encodeURIComponent("https://a.test")}`,
  );
});
