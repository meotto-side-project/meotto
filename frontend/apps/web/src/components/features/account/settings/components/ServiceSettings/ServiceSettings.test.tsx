import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

import { ACCOUNT_ERROR_NAMES } from "../../../constants/errorNames";
import { ACCOUNT_ENDPOINTS } from "../../../constants/url";
import type { MemberResponse } from "../../../schemas/account";
import { SETTINGS_SAVE_ERROR_MESSAGE } from "../../constants/settings";
import ServiceSettings from "./ServiceSettings";

const baseMember: MemberResponse = {
  id: 1,
  nickname: "멋토",
  handle: "meotto",
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
};

const createDeferred = () => {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

type Settings = Pick<MemberResponse, "notificationEnabled" | "boardPublic">;

// GET과 PATCH가 같은 상태를 보도록 묶고, PATCH 응답 시점과 결과를 테스트가 정한다.
const mockSettingsServer = (
  initial: Settings,
  { fail = false }: { fail?: boolean } = {},
) => {
  let current: MemberResponse = { ...baseMember, ...initial };
  const bodies: unknown[] = [];
  const gate = createDeferred();

  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () => HttpResponse.json(current)),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
      const body = (await request.json()) as Partial<Settings>;
      bodies.push(body);
      await gate.promise;
      if (fail) {
        return HttpResponse.json(
          { name: "INTERNAL_SERVER_ERROR", message: "서버 오류" },
          { status: 500 },
        );
      }
      current = { ...current, ...body };
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return { bodies, respond: gate.resolve };
};

const renderSettings = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      <ServiceSettings />
    </QueryClientProvider>,
  );

const notificationSwitch = () =>
  screen.getByRole("switch", { name: "칭찬 알림" });
const boardSwitch = () =>
  screen.getByRole("switch", { name: "내 칭찬판 공개" });

const waitForLoaded = () =>
  waitFor(() =>
    expect(notificationSwitch()).not.toHaveAttribute("aria-disabled"),
  );

beforeEach(() => {
  resetAccountMockState();
});

test("서비스 설정 제목과 두 토글을 보여준다", async () => {
  renderSettings();

  expect(
    screen.getByRole("region", { name: "서비스 설정" }),
  ).toBeInTheDocument();
  await waitForLoaded();
  expect(notificationSwitch()).toBeInTheDocument();
  expect(boardSwitch()).toBeInTheDocument();
});

test("내 정보를 불러오는 동안 두 토글은 누를 수 없다", async () => {
  const bodies: unknown[] = [];
  const meGate = createDeferred();
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.me), async () => {
      await meGate.promise;
      return HttpResponse.json(baseMember);
    }),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), async ({ request }) => {
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
  renderSettings();

  expect(notificationSwitch()).toHaveAttribute("aria-disabled", "true");
  expect(boardSwitch()).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(notificationSwitch());
  await userEvent.click(boardSwitch());

  meGate.resolve();
  await waitForLoaded();
  expect(bodies).toHaveLength(0);
});

describe("표시 값", () => {
  test("서버 값이 null이면 두 토글 모두 켜진 상태로 보인다", async () => {
    mockSettingsServer({ notificationEnabled: null, boardPublic: null });
    renderSettings();

    await waitForLoaded();
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "true");
    expect(boardSwitch()).toHaveAttribute("aria-checked", "true");
  });

  test("서버 값 true/false를 그대로 보여준다", async () => {
    mockSettingsServer({ notificationEnabled: false, boardPublic: true });
    renderSettings();

    await waitForLoaded();
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");
    expect(boardSwitch()).toHaveAttribute("aria-checked", "true");
  });

  test("반대 조합도 그대로 보여준다", async () => {
    mockSettingsServer({ notificationEnabled: true, boardPublic: false });
    renderSettings();

    await waitForLoaded();
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "true");
    expect(boardSwitch()).toHaveAttribute("aria-checked", "false");
  });
});

describe("토글 변경", () => {
  test("누르면 응답 전에 바로 반영하고, 바뀐 필드 하나만 PATCH로 보낸다", async () => {
    const { bodies, respond } = mockSettingsServer({
      notificationEnabled: true,
      boardPublic: true,
    });
    renderSettings();
    await waitForLoaded();

    await userEvent.click(boardSwitch());

    expect(boardSwitch()).toHaveAttribute("aria-checked", "false");
    await waitFor(() => expect(bodies).toEqual([{ boardPublic: false }]));

    respond();
    await waitFor(() =>
      expect(boardSwitch()).not.toHaveAttribute("aria-disabled"),
    );
    expect(boardSwitch()).toHaveAttribute("aria-checked", "false");
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "true");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("서버 값이 null인 토글을 처음 누르면 Off(false)를 저장한다", async () => {
    const { bodies, respond } = mockSettingsServer({
      notificationEnabled: null,
      boardPublic: null,
    });
    renderSettings();
    await waitForLoaded();

    await userEvent.click(notificationSwitch());

    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");
    await waitFor(() =>
      expect(bodies).toEqual([{ notificationEnabled: false }]),
    );
    respond();
    await waitFor(() =>
      expect(notificationSwitch()).not.toHaveAttribute("aria-disabled"),
    );
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");
  });

  test("요청 중에는 같은 토글을 다시 눌러도 요청을 보내지 않는다", async () => {
    const { bodies, respond } = mockSettingsServer({
      notificationEnabled: true,
      boardPublic: true,
    });
    renderSettings();
    await waitForLoaded();

    await userEvent.click(notificationSwitch());
    await waitFor(() => expect(bodies).toHaveLength(1));

    expect(notificationSwitch()).toHaveAttribute("aria-disabled", "true");
    expect(boardSwitch()).not.toHaveAttribute("aria-disabled");
    await userEvent.click(notificationSwitch());
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");

    respond();
    await waitFor(() =>
      expect(notificationSwitch()).not.toHaveAttribute("aria-disabled"),
    );
    expect(bodies).toEqual([{ notificationEnabled: false }]);
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");
  });

  test("저장에 실패하면 이전 값으로 되돌리고 오류 문구를 보여준다", async () => {
    const { bodies, respond } = mockSettingsServer(
      { notificationEnabled: false, boardPublic: true },
      { fail: true },
    );
    renderSettings();
    await waitForLoaded();

    await userEvent.click(notificationSwitch());
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "true");
    await waitFor(() =>
      expect(bodies).toEqual([{ notificationEnabled: true }]),
    );

    respond();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      SETTINGS_SAVE_ERROR_MESSAGE,
    );
    expect(notificationSwitch()).toHaveAttribute("aria-checked", "false");
    expect(boardSwitch()).toHaveAttribute("aria-checked", "true");
  });

  test("실패 뒤 다시 누르면 오류 문구를 지운다", async () => {
    server.use(
      http.patch(apiUrl(ACCOUNT_ENDPOINTS.settings), () =>
        HttpResponse.json(
          { name: "INTERNAL_SERVER_ERROR", message: "서버 오류" },
          { status: 500 },
        ),
      ),
    );
    renderSettings();
    await waitForLoaded();

    await userEvent.click(boardSwitch());
    await screen.findByRole("alert");
    await waitFor(() =>
      expect(boardSwitch()).not.toHaveAttribute("aria-disabled"),
    );

    server.use(
      http.patch(
        apiUrl(ACCOUNT_ENDPOINTS.settings),
        () => new HttpResponse(null, { status: 204 }),
      ),
    );
    await userEvent.click(boardSwitch());

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

test("내 정보를 불러오지 못하면 안내 문구를 보여준다", async () => {
  server.use(
    http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () =>
      HttpResponse.json(
        { name: "INTERNAL_SERVER_ERROR", message: "서버 오류" },
        { status: 500 },
      ),
    ),
  );
  renderSettings();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "설정을 불러오지 못했어요.",
  );
  expect(screen.queryByRole("switch")).not.toBeInTheDocument();
});

describe("보낸 칭찬 공개 세그먼트", () => {
  type Visibility = MemberResponse["sentPraiseVisibility"];

  const mockVisibilityServer = (
    initial: Visibility,
    { fail = false }: { fail?: boolean } = {},
  ) => {
    let current: MemberResponse = {
      ...baseMember,
      sentPraiseVisibility: initial,
    };
    const bodies: unknown[] = [];
    const gate = createDeferred();

    server.use(
      http.get(apiUrl(ACCOUNT_ENDPOINTS.me), () => HttpResponse.json(current)),
      http.patch(
        apiUrl(ACCOUNT_ENDPOINTS.sentPraiseVisibility),
        async ({ request }) => {
          const body = (await request.json()) as { visibility: Visibility };
          bodies.push(body);
          await gate.promise;
          if (fail) {
            return HttpResponse.json(
              {
                name: ACCOUNT_ERROR_NAMES.invalidVisibility,
                message: "잘못된 값",
              },
              { status: 400 },
            );
          }
          current = { ...current, sentPraiseVisibility: body.visibility };
          return new HttpResponse(null, { status: 204 });
        },
      ),
    );

    return { bodies, respond: gate.resolve };
  };

  const group = () =>
    screen.getByRole("radiogroup", { name: "보낸 칭찬 공개" });
  const option = (name: string) => within(group()).getByRole("radio", { name });
  const checkedLabels = () =>
    within(group())
      .getAllByRole("radio")
      .filter((radio) => radio.getAttribute("aria-checked") === "true")
      .map((radio) => radio.textContent);
  const waitForSegmentIdle = () =>
    waitFor(() => expect(option("전체")).not.toHaveAttribute("aria-disabled"));

  test("행 라벨로 이름 붙은 그룹에 전체, 이름만, 비공개 순서로 보여준다", async () => {
    renderSettings();
    await waitForSegmentIdle();

    expect(
      within(group())
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["전체", "이름만", "비공개"]);
  });

  test.each([
    ["ALL", "전체"],
    ["NAME_ONLY", "이름만"],
    ["PRIVATE", "비공개"],
  ] as const)(
    "서버 값 %s이면 %s 하나만 선택된 상태로 보인다",
    async (visibility, label) => {
      mockVisibilityServer(visibility);
      renderSettings();
      await waitForSegmentIdle();

      expect(checkedLabels()).toEqual([label]);
    },
  );

  test("다른 항목을 누르면 응답 전에 선택이 옮겨가고 { visibility }를 PATCH로 보낸다", async () => {
    const { bodies, respond } = mockVisibilityServer("ALL");
    renderSettings();
    await waitForSegmentIdle();

    await userEvent.click(option("비공개"));

    expect(checkedLabels()).toEqual(["비공개"]);
    await waitFor(() => expect(bodies).toEqual([{ visibility: "PRIVATE" }]));

    respond();
    await waitForSegmentIdle();
    expect(checkedLabels()).toEqual(["비공개"]);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("이미 선택된 항목을 다시 누르면 요청을 보내지 않는다", async () => {
    const { bodies } = mockVisibilityServer("NAME_ONLY");
    renderSettings();
    await waitForSegmentIdle();

    await userEvent.click(option("이름만"));

    expect(option("이름만")).not.toHaveAttribute("aria-disabled");
    expect(checkedLabels()).toEqual(["이름만"]);
    expect(bodies).toHaveLength(0);
  });

  test("요청 중에는 다른 항목을 눌러도 요청을 보내지 않는다", async () => {
    const { bodies, respond } = mockVisibilityServer("ALL");
    renderSettings();
    await waitForSegmentIdle();

    await userEvent.click(option("이름만"));
    await waitFor(() => expect(bodies).toHaveLength(1));

    expect(group()).toHaveAttribute("aria-disabled", "true");
    expect(option("비공개")).toHaveAttribute("aria-disabled", "true");
    expect(notificationSwitch()).not.toHaveAttribute("aria-disabled");
    await userEvent.click(option("비공개"));
    expect(checkedLabels()).toEqual(["이름만"]);

    respond();
    await waitForSegmentIdle();
    expect(bodies).toEqual([{ visibility: "NAME_ONLY" }]);
    expect(checkedLabels()).toEqual(["이름만"]);
  });

  test("저장에 실패하면 이전 항목으로 되돌리고 오류 문구를 보여준다", async () => {
    const { bodies, respond } = mockVisibilityServer("NAME_ONLY", {
      fail: true,
    });
    renderSettings();
    await waitForSegmentIdle();

    await userEvent.click(option("전체"));
    expect(checkedLabels()).toEqual(["전체"]);
    await waitFor(() => expect(bodies).toEqual([{ visibility: "ALL" }]));

    respond();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      SETTINGS_SAVE_ERROR_MESSAGE,
    );
    expect(checkedLabels()).toEqual(["이름만"]);
  });

  test("방향키로 이웃 항목에 포커스를 옮기며 선택하고 끝에서는 처음으로 돌아간다", async () => {
    const { bodies, respond } = mockVisibilityServer("PRIVATE");
    renderSettings();
    await waitForSegmentIdle();

    expect(option("비공개")).toHaveAttribute("tabindex", "0");
    expect(option("전체")).toHaveAttribute("tabindex", "-1");
    option("비공개").focus();
    await userEvent.keyboard("{ArrowRight}");

    expect(option("전체")).toHaveFocus();
    expect(checkedLabels()).toEqual(["전체"]);
    await waitFor(() => expect(bodies).toEqual([{ visibility: "ALL" }]));

    respond();
    await waitForSegmentIdle();
    await userEvent.keyboard("{ArrowLeft}");

    expect(option("비공개")).toHaveFocus();
    await waitFor(() =>
      expect(bodies).toEqual([
        { visibility: "ALL" },
        { visibility: "PRIVATE" },
      ]),
    );
  });
});
