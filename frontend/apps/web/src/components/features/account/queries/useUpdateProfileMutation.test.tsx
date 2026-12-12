import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it } from "vitest";

import { memberQueryKeys } from "@/lib/member/queryKeys";
import type { MemberResponse } from "@/lib/member/schemas";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";
import { useMeQuery } from "@/lib/member/useMeQuery";
import { apiUrl } from "@/mocks/apiUrl";
import { resetAccountMockState } from "@/mocks/handlers/account";
import { server } from "@/mocks/server";

import { ACCOUNT_ENDPOINTS } from "../constants/url";
import { useUpdateProfileMutation } from "./useUpdateProfileMutation";

const member: MemberResponse = {
  id: 1,
  nickname: "토마토",
  handle: "tomato",
  profileImageUrl: null,
  notificationEnabled: null,
  boardPublic: null,
  sentPraiseVisibility: "ALL",
  profileCompleted: true,
};

// AuthGuard(auth)와 계정 화면은 같은 훅으로 같은 키를 구독하므로 구독자 둘로 대신 확인한다.
const Subscriber = ({ id }: { id: string }) => {
  const me = useMeQuery();

  return <p data-testid={id}>{me.data?.nickname}</p>;
};

const SaveButton = () => {
  const update = useUpdateProfileMutation();

  return (
    <button onClick={() => update.mutate({ nickname: "새 이름" })}>저장</button>
  );
};

beforeEach(() => {
  resetAccountMockState();
});

it("프로필 저장 후 같은 캐시 항목을 보는 모든 구독자가 새 값을 본다", async () => {
  let current = member;
  server.use(
    http.get(apiUrl(MEMBER_ENDPOINTS.me), () => HttpResponse.json(current)),
    http.patch(apiUrl(ACCOUNT_ENDPOINTS.profile), async ({ request }) => {
      current = {
        ...current,
        ...((await request.json()) as Partial<MemberResponse>),
      };
      return new HttpResponse(null, { status: 204 });
    }),
  );
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={queryClient}>
      <Subscriber id="guard" />
      <Subscriber id="account" />
      <SaveButton />
    </QueryClientProvider>,
  );
  await waitFor(() =>
    expect(screen.getByTestId("guard")).toHaveTextContent("토마토"),
  );

  await userEvent.click(screen.getByRole("button", { name: "저장" }));

  await waitFor(() => {
    expect(screen.getByTestId("guard")).toHaveTextContent("새 이름");
    expect(screen.getByTestId("account")).toHaveTextContent("새 이름");
  });
  expect(
    queryClient.getQueryData<MemberResponse>(memberQueryKeys.me())?.nickname,
  ).toBe("새 이름");
  expect(
    queryClient.getQueryCache().findAll({ queryKey: memberQueryKeys.all }),
  ).toHaveLength(1);
});
