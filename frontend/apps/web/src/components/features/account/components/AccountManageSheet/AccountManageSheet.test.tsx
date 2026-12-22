import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import Providers from "@/app/providers";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { apiUrl } from "@/mocks/apiUrl";
import { updateMockMember } from "@/mocks/data/memberState";
import { MEMBER_SHARE_LINK_MOCK_URL } from "@/mocks/handlers/memberShareLink";
import { server } from "@/mocks/server";

import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import { SETTINGS_SAVE_ERROR_MESSAGE } from "../../settings/constants/settings";
import { WITHDRAW_MESSAGES } from "../../withdraw/constants/messages";
import AccountManageSheet from "./AccountManageSheet";

const replace = vi.fn<(path: string) => void>();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
}));

const ACCOUNT_TITLE = "계정관리";
const PROFILE_EDIT_TITLE = "프로필 변경";

let meRequests: number;
let shareLinkRequests: number;

const renderSheet = (onClose = vi.fn()) => {
  const view = render(
    <Providers>
      <AccountManageSheet open onClose={onClose} />
    </Providers>,
  );
  const rerenderSheet = (open: boolean) =>
    view.rerender(
      <Providers>
        <AccountManageSheet open={open} onClose={onClose} />
      </Providers>,
    );
  return { onClose, rerenderSheet };
};

const accountSheet = () =>
  screen.queryByRole("dialog", { name: ACCOUNT_TITLE });

const profileEditSheet = () =>
  screen.queryByRole("dialog", { name: PROFILE_EDIT_TITLE });

const confirmDialog = () =>
  screen.queryByRole("dialog", { name: WITHDRAW_MESSAGES.confirmTitle });

const doneDialog = () =>
  screen.queryByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });

const openProfileEdit = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    await screen.findByRole("button", { name: PROFILE_EDIT_TITLE }),
  );
  await screen.findByRole("textbox", { name: "이름" });
};

const withdraw = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
  );
  await user.click(
    screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
  );
  await screen.findByRole("dialog", { name: WITHDRAW_MESSAGES.doneTitle });
};

beforeEach(() => {
  replace.mockClear();
  meRequests = 0;
  shareLinkRequests = 0;
  updateMockMember({
    nickname: "김지운",
    handle: "jiun_kim",
    profileCompleted: true,
  });
  server.events.on("request:start", ({ request }) => {
    const { pathname } = new URL(request.url);
    if (request.method !== "GET") return;
    if (pathname === MEMBER_ENDPOINTS.me) meRequests += 1;
    if (pathname === ACCOUNT_ENDPOINTS.shareLink) shareLinkRequests += 1;
  });
});

afterEach(() => {
  vi.useRealTimers();
  server.events.removeAllListeners();
  delete window.ReactNativeWebView;
});

describe("섹션 배치", () => {
  it("내 프로필, 칭찬판 공유, 서비스 설정, 로그아웃, 회원탈퇴를 순서대로 보여준다", async () => {
    renderSheet();

    const sheet = screen.getByRole("dialog", { name: ACCOUNT_TITLE });
    await within(sheet).findByText("@jiun_kim");
    const ordered = [
      within(sheet).getByRole("region", { name: "내 프로필" }),
      within(sheet).getByRole("region", { name: "칭찬판 공유" }),
      within(sheet).getByRole("region", { name: "서비스 설정" }),
      within(sheet).getByRole("button", { name: "로그아웃" }),
      within(sheet).getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
    ];

    ordered.slice(1).forEach((element, index) => {
      expect(
        ordered[index].compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  it("섹션이 각자 데이터를 불러와 보여준다", async () => {
    renderSheet();

    expect(await screen.findByText("김지운")).toBeInTheDocument();
    expect(
      await screen.findByText(MEMBER_SHARE_LINK_MOCK_URL),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("switch", { name: "칭찬 알림" }),
    ).toBeInTheDocument();
  });
});

describe("프로필 변경 시트", () => {
  it("프로필 변경을 누르면 계정관리 시트 위에 프로필 변경 시트가 열린다", async () => {
    const user = userEvent.setup();
    renderSheet();

    await openProfileEdit(user);

    expect(profileEditSheet()).toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
  });

  it("Escape를 누르면 프로필 변경 시트만 닫히고 계정관리 시트는 남는다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await openProfileEdit(user);

    await user.keyboard("{Escape}");

    expect(profileEditSheet()).not.toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("딤 영역을 누르면 프로필 변경 시트만 닫히고 계정관리 시트는 남는다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await openProfileEdit(user);

    const backdrops = screen.getAllByTestId("account-sheet-backdrop");
    await user.click(backdrops[backdrops.length - 1]);

    expect(profileEditSheet()).not.toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("뒤로가기를 누르면 프로필 변경 시트만 닫히고 계정관리 시트는 남는다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await openProfileEdit(user);

    await user.click(screen.getByRole("button", { name: "뒤로가기" }));

    expect(profileEditSheet()).not.toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("저장에 성공하면 프로필 변경 시트만 닫히고 내 프로필이 바뀐 이름으로 보인다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await openProfileEdit(user);

    const nameInput = screen.getByRole("textbox", { name: "이름" });
    await user.clear(nameInput);
    await user.type(nameInput, "새이름");
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() => expect(profileEditSheet()).not.toBeInTheDocument());
    expect(accountSheet()).toBeInTheDocument();
    expect(await screen.findByText("새이름")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("계정관리 시트가 닫혔다 다시 열리면 프로필 변경 시트는 열려 있지 않다", async () => {
    const user = userEvent.setup();
    const { rerenderSheet } = renderSheet();
    await openProfileEdit(user);

    rerenderSheet(false);
    rerenderSheet(true);

    expect(accountSheet()).toBeInTheDocument();
    expect(profileEditSheet()).not.toBeInTheDocument();
  });
});

describe("계정관리 시트 닫기", () => {
  it("계정관리 시트만 열려 있을 때 Escape를 누르면 onClose를 호출한다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("회원탈퇴", () => {
  it("확인 팝업에서 Escape를 누르면 팝업만 닫히고 시트의 onClose는 호출되지 않는다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await user.click(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
    );

    await user.keyboard("{Escape}");

    expect(confirmDialog()).not.toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("탈퇴에 성공하면 시트는 숨고 완료 팝업만 남으며, Escape를 눌러도 팝업이 닫히지 않는다", async () => {
    const user = userEvent.setup();
    const { onClose } = renderSheet();
    await withdraw(user);

    expect(accountSheet()).not.toBeInTheDocument();

    await user.keyboard("{Escape}");

    expect(doneDialog()).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it("탈퇴 성공 후 시트가 닫혀도 완료 팝업은 남고, 확인을 누르면 로그인 화면으로 이동한다", async () => {
    const user = userEvent.setup();
    const { rerenderSheet } = renderSheet();
    await withdraw(user);

    rerenderSheet(false);

    expect(accountSheet()).not.toBeInTheDocument();
    expect(doneDialog()).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();

    await user.click(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.doneConfirm }),
    );

    expect(replace).toHaveBeenCalledExactlyOnceWith("/login");
  });

  it("탈퇴 성공으로 캐시를 비운 뒤 부모가 다시 렌더돼도 시트가 다시 보이지 않고 내 정보와 공유 링크를 다시 요청하지 않는다", async () => {
    const user = userEvent.setup();
    const { rerenderSheet } = renderSheet();
    await screen.findByText(MEMBER_SHARE_LINK_MOCK_URL);
    await screen.findByText("@jiun_kim");
    const meBefore = meRequests;
    const shareLinkBefore = shareLinkRequests;

    await withdraw(user);
    // 부모가 다시 렌더되는 경우를 흉내 낸 뒤, 요청이 나갈 시간을 주려고 사용자 입력을 한 번 더 기다린다.
    rerenderSheet(true);
    await user.keyboard("{Escape}");

    expect(accountSheet()).not.toBeInTheDocument();
    expect(meRequests).toBe(meBefore);
    expect(shareLinkRequests).toBe(shareLinkBefore);
    expect(doneDialog()).toBeInTheDocument();
  });

  it("탈퇴 후 시트를 닫았다 다시 열어도 시트가 열리지 않고 내 정보와 공유 링크를 다시 요청하지 않는다", async () => {
    const user = userEvent.setup();
    const { rerenderSheet } = renderSheet();
    await screen.findByText(MEMBER_SHARE_LINK_MOCK_URL);
    await screen.findByText("@jiun_kim");
    const meBefore = meRequests;
    const shareLinkBefore = shareLinkRequests;

    await withdraw(user);
    rerenderSheet(false);
    rerenderSheet(true);
    // 요청이 나갈 시간을 주려고 사용자 입력을 한 번 더 기다린다.
    await user.keyboard("{Escape}");

    expect(accountSheet()).not.toBeInTheDocument();
    expect(meRequests).toBe(meBefore);
    expect(shareLinkRequests).toBe(shareLinkBefore);
    expect(doneDialog()).toBeInTheDocument();
  });

  it("설정 저장 실패 토스트가 떠 있는 채로 탈퇴해도 토스트가 사라질 때 내 정보와 공유 링크를 다시 요청하지 않는다", async () => {
    // 토스트가 3초 뒤 사라지며 섹션이 다시 렌더되는 순간을 앞당기려고 가짜 타이머를 쓰고, MSW 응답과 대기는 실제 시간처럼 흐르게 둔다.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    server.use(
      http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), () =>
        HttpResponse.json(
          { name: "INTERNAL_SERVER_ERROR", message: "서버 메시지" },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderSheet();
    await screen.findByText(MEMBER_SHARE_LINK_MOCK_URL);
    const toggle = await screen.findByRole("switch", { name: "칭찬 알림" });
    await waitFor(() => expect(toggle).toBeEnabled());

    await user.click(toggle);
    await screen.findByText(SETTINGS_SAVE_ERROR_MESSAGE);
    // 실패 뒤 무효화 재조회가 끝나야 토글이 다시 켜지므로, 그 요청까지 센 뒤 기준값을 잡는다.
    await waitFor(() => expect(toggle).toBeEnabled());
    const meBefore = meRequests;
    const shareLinkBefore = shareLinkRequests;

    await withdraw(user);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    // 요청이 나갈 시간을 주려고 사용자 입력을 한 번 더 기다린다.
    await user.keyboard("{Escape}");

    expect(
      screen.queryByText(SETTINGS_SAVE_ERROR_MESSAGE),
    ).not.toBeInTheDocument();
    expect(meRequests).toBe(meBefore);
    expect(shareLinkRequests).toBe(shareLinkBefore);
    expect(doneDialog()).toBeInTheDocument();
  });

  it("탈퇴 요청이 실패하면 완료 팝업 없이 시트가 그대로 남는다", async () => {
    server.use(
      http.delete(apiUrl(ACCOUNT_ENDPOINTS.withdraw), () =>
        HttpResponse.json(
          { name: "INTERNAL_SERVER_ERROR", message: "서버 메시지" },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderSheet();
    await user.click(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.trigger }),
    );

    await user.click(
      screen.getByRole("button", { name: WITHDRAW_MESSAGES.submit }),
    );

    await waitFor(() => expect(confirmDialog()).not.toBeInTheDocument());
    expect(doneDialog()).not.toBeInTheDocument();
    expect(accountSheet()).toBeInTheDocument();
  });
});
