import { afterEach, expect, it, vi } from "vitest";

import { shareOrCopy } from "./shareOrCopy";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("text가 있으면 공유 시트에 text와 url을 함께 넘긴다", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });

  await expect(shareOrCopy("https://a.test", "문구")).resolves.toBe("shared");
  expect(share).toHaveBeenCalledExactlyOnceWith({
    text: "문구",
    url: "https://a.test",
  });
});

it("text가 없으면 url만 넘긴다", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });

  await shareOrCopy("https://a.test");
  expect(share).toHaveBeenCalledExactlyOnceWith({ url: "https://a.test" });
});

it("공유를 지원하지 않으면 text와 url을 두 줄로 복사한다", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });

  await expect(shareOrCopy("https://a.test", "문구")).resolves.toBe("copied");
  expect(writeText).toHaveBeenCalledExactlyOnceWith("문구\nhttps://a.test");
});
