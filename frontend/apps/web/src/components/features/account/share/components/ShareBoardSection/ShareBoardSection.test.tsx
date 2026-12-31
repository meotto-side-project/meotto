import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { QRCodeSVG } from "qrcode.react";
import { afterEach, describe, expect, test, vi } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { MEMBER_SHARE_LINK_MOCK_URL } from "@/mocks/handlers/memberShareLink";
import { server } from "@/mocks/server";

import { ACCOUNT_ENDPOINTS } from "../../../constants/url";
import { SHARE_BOARD_MESSAGES } from "../../constants/messages";
import { KAKAO_SDK } from "../../utils/kakaoSdk";
import ShareBoardSection from "./ShareBoardSection";

const renderSection = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <ShareBoardSection />
    </QueryClientProvider>,
  );

const pathData = (svg: Element) =>
  Array.from(svg.querySelectorAll("path"), (path) => path.getAttribute("d"));

const qrPathDataFor = (value: string) => {
  const { container, unmount } = render(<QRCodeSVG value={value} />);
  const svg = container.querySelector("svg");
  if (!svg) throw new Error("QR svg가 렌더되지 않았다");
  const data = pathData(svg);
  unmount();
  return data;
};

const findCopyButton = async () => {
  const button = await screen.findByRole("button", {
    name: SHARE_BOARD_MESSAGES.copyLinkAriaLabel,
  });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
};

const mockExecCommand = (result: boolean) => {
  const execCommand = vi.fn(() => result);
  Object.defineProperty(document, "execCommand", {
    configurable: true,
    writable: true,
    value: execCommand,
  });
  return execCommand;
};

const mockNavigatorShare = (impl: () => Promise<void>) => {
  const share = vi.fn(impl);
  Object.defineProperty(navigator, "share", {
    configurable: true,
    writable: true,
    value: share,
  });
  return share;
};

const findMoreButton = async () => {
  const button = await screen.findByRole("button", {
    name: SHARE_BOARD_MESSAGES.moreShareAriaLabel,
  });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
};

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, "execCommand");
  Reflect.deleteProperty(navigator, "share");
  Reflect.deleteProperty(window, "Kakao");
  vi.unstubAllEnvs();
});

describe("SNS 공유", () => {
  test("네이버 링크는 인코딩한 공유 url을 새 창으로 연다", async () => {
    renderSection();

    const link = await screen.findByRole("link", {
      name: SHARE_BOARD_MESSAGES.naverShareAriaLabel,
    });

    expect(link).toHaveAttribute(
      "href",
      `https://share.naver.com/web/shareView?url=${encodeURIComponent(MEMBER_SHARE_LINK_MOCK_URL)}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  test("더보기는 공유 시트가 있으면 url로 연다", async () => {
    const user = userEvent.setup();
    const share = mockNavigatorShare(() => Promise.resolve());
    renderSection();

    await user.click(await findMoreButton());

    expect(share).toHaveBeenCalledExactlyOnceWith({
      url: MEMBER_SHARE_LINK_MOCK_URL,
    });
  });

  describe("카카오톡", () => {
    const findKakaoButton = async () => {
      const button = await screen.findByRole("button", {
        name: SHARE_BOARD_MESSAGES.kakaoShareAriaLabel,
      });
      await waitFor(() => expect(button).toBeEnabled());
      return button;
    };

    const mockKakaoSdk = (sendScrap: () => unknown) => {
      const sdk = {
        init: vi.fn(),
        isInitialized: () => true,
        Share: { sendScrap: vi.fn(sendScrap), sendDefault: vi.fn() },
      };
      window.Kakao = sdk;
      return sdk;
    };

    test("SDK가 준비돼 있으면 sendScrap으로 공유 링크를 보낸다", async () => {
      const user = userEvent.setup();
      const { Share } = mockKakaoSdk(() => undefined);
      const share = mockNavigatorShare(() => Promise.resolve());
      renderSection();

      await user.click(await findKakaoButton());

      expect(Share.sendScrap).toHaveBeenCalledExactlyOnceWith({
        requestUrl: MEMBER_SHARE_LINK_MOCK_URL,
      });
      expect(share).not.toHaveBeenCalled();
    });

    test("SDK가 없으면 공유 시트를 url로 연다", async () => {
      const user = userEvent.setup();
      const share = mockNavigatorShare(() => Promise.resolve());
      renderSection();

      await user.click(await findKakaoButton());

      expect(share).toHaveBeenCalledExactlyOnceWith({
        url: MEMBER_SHARE_LINK_MOCK_URL,
      });
    });

    test("sendScrap이 실패하면 공유 시트로 대신한다", async () => {
      const user = userEvent.setup();
      mockKakaoSdk(() => {
        throw new Error("sdk error");
      });
      const share = mockNavigatorShare(() => Promise.resolve());
      renderSection();

      await user.click(await findKakaoButton());

      await waitFor(() =>
        expect(share).toHaveBeenCalledExactlyOnceWith({
          url: MEMBER_SHARE_LINK_MOCK_URL,
        }),
      );
    });

    test("카카오 JS 키가 없으면 SDK 스크립트를 넣지 않는다", async () => {
      vi.stubEnv("NEXT_PUBLIC_KAKAO_JS_KEY", "");
      renderSection();

      await findKakaoButton();

      expect(
        document.querySelector(`script[src="${KAKAO_SDK.src}"]`),
      ).not.toBeInTheDocument();
    });
  });

  test("공유 시트를 취소하면 토스트를 보여주지 않는다", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    const share = mockNavigatorShare(() =>
      Promise.reject(new DOMException("cancel", "AbortError")),
    );
    renderSection();

    await user.click(await findMoreButton());

    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(writeText).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  test("공유 시트가 없으면 링크를 복사하고 성공 토스트를 보여준다", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    renderSection();

    await user.click(await findMoreButton());

    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      MEMBER_SHARE_LINK_MOCK_URL,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      SHARE_BOARD_MESSAGES.copySuccess,
    );
  });

  test("불러오는 중에는 SNS 공유를 누를 수 없다", () => {
    renderSection();

    expect(
      screen.getByRole("button", {
        name: SHARE_BOARD_MESSAGES.moreShareAriaLabel,
      }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", {
        name: SHARE_BOARD_MESSAGES.naverShareAriaLabel,
      }),
    ).not.toBeInTheDocument();
  });
});

describe("공유 링크 표시", () => {
  test("링크 텍스트는 공유 링크 url 그대로 보인다", async () => {
    renderSection();

    const button = await findCopyButton();

    expect(button).toHaveAccessibleDescription(MEMBER_SHARE_LINK_MOCK_URL);
    expect(button.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(MEMBER_SHARE_LINK_MOCK_URL)).toBeInTheDocument();
  });

  test("복사 아이콘은 링크 텍스트 앞(왼쪽)에 있다", async () => {
    renderSection();

    const button = await findCopyButton();
    const icon = button.querySelector("svg");
    const urlText = screen.getByText(MEMBER_SHARE_LINK_MOCK_URL);

    if (!icon) throw new Error("복사 아이콘이 렌더되지 않았다");
    expect(
      icon.compareDocumentPosition(urlText) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  test("QR코드는 공유 링크 url을 담는다", async () => {
    const expected = qrPathDataFor(MEMBER_SHARE_LINK_MOCK_URL);
    const otherUrl = qrPathDataFor("https://meotto.io.kr/s/other-token");

    renderSection();

    const qr = await screen.findByRole("img", {
      name: SHARE_BOARD_MESSAGES.qrAriaLabel,
    });
    expect(pathData(qr)).toEqual(expected);
    expect(pathData(qr)).not.toEqual(otherUrl);
  });

  test("불러오는 중에는 복사 버튼을 누를 수 없다", () => {
    renderSection();

    expect(
      screen.getByRole("button", {
        name: SHARE_BOARD_MESSAGES.copyLinkAriaLabel,
      }),
    ).toBeDisabled();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("링크 복사", () => {
  test("누르면 공유 링크 url을 클립보드에 쓰고 성공 토스트를 보여준다", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    renderSection();

    await user.click(await findCopyButton());

    expect(writeText).toHaveBeenCalledExactlyOnceWith(
      MEMBER_SHARE_LINK_MOCK_URL,
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      SHARE_BOARD_MESSAGES.copySuccess,
    );
  });

  test("클립보드 쓰기가 실패하면 execCommand 폴백으로 복사한다", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );
    const execCommand = mockExecCommand(true);
    renderSection();

    await user.click(await findCopyButton());

    expect(execCommand).toHaveBeenCalledWith("copy");
    expect(await screen.findByRole("status")).toHaveTextContent(
      SHARE_BOARD_MESSAGES.copySuccess,
    );
  });

  test("클립보드와 execCommand가 모두 실패하면 실패 토스트를 보여준다", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );
    mockExecCommand(false);
    renderSection();

    await user.click(await findCopyButton());

    expect(await screen.findByRole("status")).toHaveTextContent(
      SHARE_BOARD_MESSAGES.copyFailure,
    );
  });
});

describe("조회 실패", () => {
  test("오류 문구와 다시 시도 버튼을 보여주고, 다시 시도하면 링크를 불러온다", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        apiUrl(ACCOUNT_ENDPOINTS.shareLink),
        () =>
          HttpResponse.json(
            { name: "INTERNAL_SERVER_ERROR", message: "x" },
            { status: 500 },
          ),
        { once: true },
      ),
    );
    renderSection();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      SHARE_BOARD_MESSAGES.loadError,
    );

    await user.click(
      screen.getByRole("button", { name: SHARE_BOARD_MESSAGES.retry }),
    );

    expect(
      await screen.findByText(MEMBER_SHARE_LINK_MOCK_URL),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
