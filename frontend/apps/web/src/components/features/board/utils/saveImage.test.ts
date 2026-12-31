import { afterEach, expect, it, vi } from "vitest";

import { saveImage } from "./saveImage";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const stubObjectUrl = () => {
  const createObjectURL = vi.fn(() => "blob:badge");
  const revokeObjectURL = vi.fn();
  vi.stubGlobal(
    "URL",
    Object.assign(URL, { createObjectURL, revokeObjectURL }),
  );
  return { createObjectURL, revokeObjectURL };
};

it("이미지를 받아 지정한 파일명으로 다운로드한다", async () => {
  const { revokeObjectURL } = stubObjectUrl();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, blob: async () => new Blob(["svg"]) })),
  );
  const clicked: { download: string; href: string }[] = [];
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push({ download: this.download, href: this.href });
    });

  await expect(saveImage("/a.svg", "햄버거.svg")).resolves.toBe(true);

  expect(click).toHaveBeenCalledOnce();
  expect(clicked).toEqual([{ download: "햄버거.svg", href: "blob:badge" }]);
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:badge");
});

it("응답이 실패하면 false다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 404 })),
  );

  await expect(saveImage("/a.svg", "a.svg")).resolves.toBe(false);
});

it("네트워크 오류면 false다", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("network");
    }),
  );

  await expect(saveImage("/a.svg", "a.svg")).resolves.toBe(false);
});
