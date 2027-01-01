import { afterEach, expect, it, vi } from "vitest";

import { shareToKakao } from "./kakaoSdk";

const URL = "https://a.test";

const mockKakao = (overrides: {
  sendScrap?: () => unknown;
  sendDefault?: () => unknown;
}) => {
  const Share = {
    sendScrap: vi.fn(overrides.sendScrap),
    sendDefault: vi.fn(overrides.sendDefault),
  };
  window.Kakao = { init: vi.fn(), isInitialized: () => true, Share };
  return Share;
};

afterEach(() => {
  delete window.Kakao;
  vi.unstubAllGlobals();
});

it("text가 있으면 sendDefault 텍스트 템플릿으로 보낸다", async () => {
  const Share = mockKakao({});

  await expect(shareToKakao(URL, "문구")).resolves.toBe("shared");
  expect(Share.sendDefault).toHaveBeenCalledExactlyOnceWith({
    objectType: "text",
    text: "문구",
    link: { webUrl: URL, mobileWebUrl: URL },
  });
  expect(Share.sendScrap).not.toHaveBeenCalled();
});

it("text가 없으면 sendScrap으로 보낸다", async () => {
  const Share = mockKakao({});

  await expect(shareToKakao(URL)).resolves.toBe("shared");
  expect(Share.sendScrap).toHaveBeenCalledExactlyOnceWith({ requestUrl: URL });
  expect(Share.sendDefault).not.toHaveBeenCalled();
});

it("sendDefault가 실패하면 text와 url을 공유 시트로 대신한다", async () => {
  mockKakao({
    sendDefault: () => {
      throw new Error("fail");
    },
  });
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });

  await expect(shareToKakao(URL, "문구")).resolves.toBe("shared");
  expect(share).toHaveBeenCalledExactlyOnceWith({ text: "문구", url: URL });
});

it("SDK가 준비되지 않았으면 text와 url을 공유 시트로 대신한다", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share });

  await expect(shareToKakao(URL, "문구")).resolves.toBe("shared");
  expect(share).toHaveBeenCalledExactlyOnceWith({ text: "문구", url: URL });
});
