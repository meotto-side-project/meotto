import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { useState } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AUTH_PATHS } from "@/lib/api/authPaths";
import { memberQueryKeys } from "@/lib/member/queryKeys";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import {
  PROFILE_IMAGE_ENDPOINT,
  PROFILE_IMAGE_ERROR_NAMES,
} from "@/lib/profileImage/uploadProfileImage";
import { apiUrl } from "@/mocks/apiUrl";
import { updateMockMember } from "@/mocks/data/memberState";
import { server } from "@/mocks/server";

import { ACCOUNT_ERROR_NAMES } from "../../constants/errorNames";
import { ACCOUNT_MESSAGES } from "../../constants/messages";
import { ACCOUNT_ENDPOINTS } from "../../constants/url";
import MyProfileSection from "../MyProfileSection/MyProfileSection";
import ProfileEditSheet from "./ProfileEditSheet";

const INITIAL_IMAGE = "https://images.meotto.test/profile/initial.jpg";
const UPLOADED_IMAGE = "https://images.meotto.test/profile/mock.jpg";

let queryClient: QueryClient;

const createClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

const renderSheet = () => {
  queryClient = createClient();
  const props = { onBack: vi.fn(), onClose: vi.fn(), onSaved: vi.fn() };
  render(
    <QueryClientProvider client={queryClient}>
      <ProfileEditSheet open {...props} />
    </QueryClientProvider>,
  );
  return props;
};

const nameInput = () => screen.findByRole("textbox", { name: "이름" });
const saveButton = () => screen.getByRole("button", { name: "저장" });
const photoButton = () =>
  screen.getByRole("button", { name: "프로필 사진 변경" });
const preview = () =>
  screen.queryByRole("img", { name: "프로필 사진 미리보기" });

const apiError = (name: string, status: number) =>
  HttpResponse.json({ name, message: "서버 메시지" }, { status });

const capturePatch = () => {
  const bodies: unknown[] = [];
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async ({ request }) => {
      bodies.push(await request.json());
      return new HttpResponse(null, { status: 204 });
    }),
  );
  return bodies;
};

const postMessage = vi.fn();

const dispatchPicked = (payload: unknown) =>
  act(() => {
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { type: "PROFILE_IMAGE_PICKED", payload },
      }),
    );
  });

const pickedPayload = {
  status: "picked",
  mimeType: "image/jpeg",
  base64: btoa("image-bytes"),
};

const replaceName = async (value: string) => {
  const input = await nameInput();
  await userEvent.clear(input);
  if (value !== "") {
    await userEvent.type(input, value);
  }
};

beforeEach(() => {
  postMessage.mockClear();
  window.ReactNativeWebView = { postMessage };
  updateMockMember({
    nickname: "김지운",
    handle: "jiun_kim",
    profileImageUrl: INITIAL_IMAGE,
    profileCompleted: true,
  });
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("프로필 변경 제목과 뒤로가기, 이름, 프로필 사진, 저장을 보여준다", async () => {
  const { onBack } = renderSheet();

  expect(
    screen.getByRole("dialog", { name: "프로필 변경" }),
  ).toBeInTheDocument();
  expect(await nameInput()).toHaveValue("김지운");
  expect(
    screen.getByRole("group", { name: "프로필 사진" }),
  ).toBeInTheDocument();
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);

  await userEvent.click(screen.getByRole("button", { name: "뒤로가기" }));
  expect(onBack).toHaveBeenCalledOnce();
});

test("아이디는 프로필 변경 시트에 보여주지 않는다", async () => {
  renderSheet();
  await nameInput();

  expect(screen.queryByText(/jiun_kim/)).not.toBeInTheDocument();
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
});

test("사진이 없으면 미리보기 대신 빈 카드를 보여준다", async () => {
  updateMockMember({ profileImageUrl: null });
  renderSheet();
  await nameInput();

  expect(preview()).not.toBeInTheDocument();
  expect(photoButton()).toBeEnabled();
});

test("바뀐 것이 없으면 저장할 수 없다", async () => {
  renderSheet();
  await nameInput();

  expect(saveButton()).toBeDisabled();
});

test("이름을 처음 값으로 되돌리면 다시 저장할 수 없다", async () => {
  renderSheet();
  await replaceName("새 이름");
  expect(saveButton()).toBeEnabled();

  await replaceName("김지운");

  expect(saveButton()).toBeDisabled();
});

test.each(["a", "열한글자이름이에요오오", "토마토🍅", "토마토!"])(
  "이름이 규칙을 벗어나면(%s) 입력창 아래 문구를 보여주고 저장할 수 없다",
  async (value) => {
    const bodies = capturePatch();
    renderSheet();

    await replaceName(value);

    const input = await nameInput();
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(ACCOUNT_MESSAGES.nicknameInvalid);
    expect(input).toHaveClass("border-danger");
    expect(saveButton()).toBeDisabled();
    await userEvent.click(saveButton());
    expect(bodies).toEqual([]);
  },
);

test("이름을 비우면 문구를 보여주고 저장할 수 없다", async () => {
  renderSheet();

  await replaceName("");

  expect(await nameInput()).toHaveAccessibleDescription(
    ACCOUNT_MESSAGES.nicknameInvalid,
  );
  expect(saveButton()).toBeDisabled();
});

test("이름은 앞뒤 공백을 자르지 않고 그대로 보낸다", async () => {
  const bodies = capturePatch();
  renderSheet();

  await replaceName(" 새 이름 ");
  await userEvent.click(saveButton());

  await waitFor(() => expect(bodies).toEqual([{ nickname: " 새 이름 " }]));
});

test("이름만 바꾸면 nickname만 보내고 저장 후 me를 갱신한 뒤 onSaved를 호출한다", async () => {
  const bodies = capturePatch();
  const { onSaved } = renderSheet();
  await replaceName("새 이름");
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");

  await userEvent.click(saveButton());

  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(bodies).toEqual([{ nickname: "새 이름" }]);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: memberQueryKeys.me() });
  expect(invalidate.mock.invocationCallOrder[0]).toBeLessThan(
    onSaved.mock.invocationCallOrder[0],
  );
});

test("사진 카드를 누르면 네이티브에 PICK_PROFILE_IMAGE를 보낸다", async () => {
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());

  expect(postMessage).toHaveBeenCalledWith(
    JSON.stringify({ type: "PICK_PROFILE_IMAGE" }),
  );
});

test("사진을 고르면 업로드해 미리보기를 바꾸고 저장 시 profileImageUrl만 보낸다", async () => {
  let uploadRequested = false;
  server.use(
    // jsdom의 FormData는 Node fetch가 multipart로 보내지 못해 본문 검증은 핸들러 테스트에서 한다.
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), () => {
      uploadRequested = true;
      return HttpResponse.json({ imageUrl: UPLOADED_IMAGE }, { status: 201 });
    }),
  );
  const bodies = capturePatch();
  const { onSaved } = renderSheet();
  await nameInput();
  expect(saveButton()).toBeDisabled();

  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);

  await waitFor(() => expect(preview()).toHaveAttribute("src", UPLOADED_IMAGE));
  expect(uploadRequested).toBe(true);
  expect(saveButton()).toBeEnabled();
  await userEvent.click(saveButton());
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(bodies).toEqual([{ profileImageUrl: UPLOADED_IMAGE }]);
});

test("이름과 사진을 모두 바꾸면 두 필드를 함께 보낸다", async () => {
  const bodies = capturePatch();
  renderSheet();
  await replaceName("새 이름");

  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);
  await waitFor(() => expect(preview()).toHaveAttribute("src", UPLOADED_IMAGE));
  await userEvent.click(saveButton());

  await waitFor(() =>
    expect(bodies).toEqual([
      { nickname: "새 이름", profileImageUrl: UPLOADED_IMAGE },
    ]),
  );
});

test("업로드 중에는 사진 카드와 저장을 누를 수 없다", async () => {
  let release: () => void = () => {};
  server.use(
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), async () => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return HttpResponse.json({ imageUrl: UPLOADED_IMAGE }, { status: 201 });
    }),
  );
  renderSheet();
  await replaceName("새 이름");

  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);

  await waitFor(() => expect(photoButton()).toBeDisabled());
  expect(photoButton()).toHaveAttribute("aria-busy", "true");
  expect(saveButton()).toBeDisabled();
  release();
  await waitFor(() => expect(photoButton()).toBeEnabled());
  expect(saveButton()).toBeEnabled();
});

test("저장 요청 중에는 저장을 다시 누를 수 없다", async () => {
  let release: () => void = () => {};
  let requests = 0;
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async () => {
      requests += 1;
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { onSaved } = renderSheet();
  await replaceName("새 이름");

  await userEvent.click(saveButton());

  await waitFor(() => expect(saveButton()).toBeDisabled());
  await userEvent.click(saveButton());
  expect(requests).toBe(1);
  release();
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
});

test("저장 요청 중에는 이름 입력과 사진 카드도 막아 보낸 뒤의 변경이 사라지지 않게 한다", async () => {
  let release: () => void = () => {};
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async () => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const { onSaved } = renderSheet();
  await replaceName("새 이름");

  await userEvent.click(saveButton());

  await waitFor(() => expect(saveButton()).toBeDisabled());
  expect(await nameInput()).toBeDisabled();
  expect(photoButton()).toBeDisabled();
  expect(
    screen.queryByRole("button", { name: "이름 지우기" }),
  ).not.toBeInTheDocument();
  release();
  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
});

test("시트가 열린 동안 내 정보가 다시 불러와져도 손대지 않은 사진은 보내지 않는다", async () => {
  const REFRESHED_IMAGE = "https://images.meotto.test/profile/refreshed.jpg";
  const bodies = capturePatch();
  renderSheet();
  await nameInput();

  updateMockMember({ profileImageUrl: REFRESHED_IMAGE });
  await act(() =>
    queryClient.invalidateQueries({ queryKey: memberQueryKeys.me() }),
  );
  await waitFor(() =>
    expect(
      queryClient.getQueryData<{ profileImageUrl: string }>(
        memberQueryKeys.me(),
      )?.profileImageUrl,
    ).toBe(REFRESHED_IMAGE),
  );
  expect(saveButton()).toBeDisabled();

  await replaceName("새 이름");
  await userEvent.click(saveButton());

  await waitFor(() => expect(bodies).toEqual([{ nickname: "새 이름" }]));
});

test("저장 후 내 정보 다시 불러오기가 끝나지 않아도 저장을 마치고 시트를 닫는다", async () => {
  const { onSaved } = renderSheet();
  await replaceName("새 이름");
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => new Promise<never>(() => {})),
  );

  await userEvent.click(saveButton());

  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(
    queryClient.getQueryData<{ nickname: string }>(memberQueryKeys.me())
      ?.nickname,
  ).toBe("새 이름");
});

test("저장 후 내 정보 다시 불러오기가 실패해도 저장한 값을 캐시에 반영하고 시트를 닫는다", async () => {
  const { onSaved } = renderSheet();
  await replaceName("새 이름");
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () =>
      apiError("INTERNAL_SERVER_ERROR", 500),
    ),
  );

  await userEvent.click(saveButton());

  await waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
  expect(
    queryClient.getQueryData<{ nickname: string; profileImageUrl: string }>(
      memberQueryKeys.me(),
    ),
  ).toMatchObject({ nickname: "새 이름", profileImageUrl: INITIAL_IMAGE });
});

test("사진 권한이 거부되면 권한 안내 토스트를 보여준다", async () => {
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());
  dispatchPicked({ status: "denied" });

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.photoPermissionDenied,
    ),
  );
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);
});

test("앱이 사진을 불러오지 못하면 사진 불러오기 실패 토스트를 보여준다", async () => {
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());
  dispatchPicked({ status: "error" });

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.photoLoadFailed,
    ),
  );
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);
});

test("업로드가 실패하면 서버 오류 토스트를 보여주고 미리보기를 바꾸지 않는다", async () => {
  server.use(
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), () =>
      apiError(PROFILE_IMAGE_ERROR_NAMES.invalidImage, 400),
    ),
  );
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.serverError,
    ),
  );
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);
  expect(saveButton()).toBeDisabled();
});

test("업로드가 401이고 재발급도 실패하면 업로드 실패 토스트를 보여주지 않는다", async () => {
  const counter = { upload: 0, reissue: 0 };
  server.use(
    http.post(apiUrl(PROFILE_IMAGE_ENDPOINT), () => {
      counter.upload += 1;
      return apiError("INVALID_TOKEN", 401);
    }),
    http.post(apiUrl(AUTH_PATHS.reissue), () => {
      counter.reissue += 1;
      return apiError("INVALID_REFRESH_TOKEN", 401);
    }),
  );
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);

  await waitFor(() => expect(counter).toEqual({ upload: 1, reissue: 1 }));
  await waitFor(() =>
    expect(photoButton()).toHaveAttribute("aria-busy", "false"),
  );
  expect(counter).toEqual({ upload: 1, reissue: 1 });
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);
  expect(saveButton()).toBeDisabled();
});

test("사진 선택을 취소하면 아무것도 바꾸지 않는다", async () => {
  renderSheet();
  await nameInput();

  await userEvent.click(photoButton());
  dispatchPicked({ status: "cancelled" });

  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(preview()).toHaveAttribute("src", INITIAL_IMAGE);
  expect(saveButton()).toBeDisabled();
});

test("서버가 INVALID_NICKNAME을 주면 이름 입력창 아래 문구를 보이고 시트를 닫지 않는다", async () => {
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), () =>
      apiError(ACCOUNT_ERROR_NAMES.invalidNickname, 400),
    ),
  );
  const { onSaved } = renderSheet();
  await replaceName("새 이름");

  await userEvent.click(saveButton());

  await waitFor(async () =>
    expect(await nameInput()).toHaveAccessibleDescription(
      ACCOUNT_MESSAGES.nicknameInvalid,
    ),
  );
  expect(await nameInput()).toHaveAttribute("aria-invalid", "true");
  expect(await nameInput()).toHaveValue("새 이름");
  expect(onSaved).not.toHaveBeenCalled();
});

test("이름을 고치면 서버 오류 문구가 사라진다", async () => {
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), () =>
      apiError(ACCOUNT_ERROR_NAMES.invalidNickname, 400),
    ),
  );
  renderSheet();
  await replaceName("새 이름");
  await userEvent.click(saveButton());
  await screen.findByText(ACCOUNT_MESSAGES.nicknameInvalid);

  await userEvent.type(await nameInput(), "다");

  expect(
    screen.queryByText(ACCOUNT_MESSAGES.nicknameInvalid),
  ).not.toBeInTheDocument();
});

test("5xx면 서버 오류 토스트를 보이고 입력값을 유지한다", async () => {
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), () =>
      apiError("INTERNAL_SERVER_ERROR", 500),
    ),
  );
  const { onSaved } = renderSheet();
  await replaceName("새 이름");

  await userEvent.click(saveButton());

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.serverError,
    ),
  );
  expect(await nameInput()).toHaveValue("새 이름");
  expect(onSaved).not.toHaveBeenCalled();
});

test("네트워크 실패도 서버 오류 토스트로 안내한다", async () => {
  server.use(
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), () => HttpResponse.error()),
  );
  renderSheet();
  await replaceName("새 이름");

  await userEvent.click(saveButton());

  await waitFor(() =>
    expect(screen.getByRole("status")).toHaveTextContent(
      ACCOUNT_MESSAGES.serverError,
    ),
  );
});

test("내 정보를 불러오지 못하면 안내와 다시 시도 버튼을 보여준다", async () => {
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => apiError("INTERNAL", 500)),
  );
  renderSheet();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    ACCOUNT_MESSAGES.loadFailed,
  );
  server.resetHandlers();
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));

  expect(await nameInput()).toHaveValue("김지운");
});

const ProfileFlow = () => {
  const [editing, setEditing] = useState(false);

  return (
    <>
      <MyProfileSection onEditProfile={() => setEditing(true)} />
      <ProfileEditSheet
        open={editing}
        onBack={() => setEditing(false)}
        onClose={() => setEditing(false)}
        onSaved={() => setEditing(false)}
      />
    </>
  );
};

test("저장하면 시트가 닫히고 내 프로필 영역이 새 이름과 사진으로 바뀐다", async () => {
  queryClient = createClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ProfileFlow />
    </QueryClientProvider>,
  );
  expect(await screen.findByText("김지운")).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "프로필 변경" }));
  await replaceName("새 이름");
  await userEvent.click(photoButton());
  dispatchPicked(pickedPayload);
  await waitFor(() => expect(preview()).toHaveAttribute("src", UPLOADED_IMAGE));
  await userEvent.click(saveButton());

  await waitFor(() =>
    expect(
      screen.queryByRole("dialog", { name: "프로필 변경" }),
    ).not.toBeInTheDocument(),
  );
  expect(screen.getByText("새 이름")).toBeInTheDocument();
  expect(screen.getByText("@jiun_kim")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "내 프로필 사진" })).toHaveAttribute(
    "src",
    UPLOADED_IMAGE,
  );
});

test("저장한 뒤에도 이름을 다시 바꿀 수 있다", async () => {
  queryClient = createClient();
  render(
    <QueryClientProvider client={queryClient}>
      <ProfileFlow />
    </QueryClientProvider>,
  );
  await screen.findByText("김지운");

  for (const next of ["첫 변경", "두번째 변경"]) {
    await userEvent.click(screen.getByRole("button", { name: "프로필 변경" }));
    await replaceName(next);
    await userEvent.click(saveButton());
    expect(await screen.findByText(next)).toBeInTheDocument();
  }
  expect(screen.queryByText("첫 변경")).not.toBeInTheDocument();
});
