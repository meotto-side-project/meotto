import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test } from "vitest";

import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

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
