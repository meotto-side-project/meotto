import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { ApiError, isSessionEnded } from "./ApiError";
import { AUTH_PATHS } from "./authPaths";
import { del, get, patch, post } from "./client";

const BASE = "https://api.test";
const PATH = "/api/members/handle-suggestion";

type Captured = {
  method: string;
  url: string;
  contentType: string | null;
  body: string;
};

function captureRequests(captured: Captured[]) {
  const record = async ({ request }: { request: Request }) => {
    captured.push({
      method: request.method,
      url: request.url,
      contentType: request.headers.get("content-type"),
      body: await request.text(),
    });
    return HttpResponse.json({ ok: true });
  };
  server.use(
    http.get(`${BASE}${PATH}`, record),
    http.post(`${BASE}${PATH}`, record),
    http.patch(`${BASE}${PATH}`, record),
    http.delete(`${BASE}${PATH}`, record),
  );
}

describe("요청 구성", () => {
  it("get은 GET으로 base + path에 본문 없이 요청한다", async () => {
    const captured: Captured[] = [];
    captureRequests(captured);

    await get(PATH);

    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({
      method: "GET",
      url: `${BASE}${PATH}`,
      contentType: null,
      body: "",
    });
  });

  it("del은 DELETE로 본문 없이 요청한다", async () => {
    const captured: Captured[] = [];
    captureRequests(captured);

    await del(PATH);

    expect(captured[0]).toMatchObject({
      method: "DELETE",
      url: `${BASE}${PATH}`,
      contentType: null,
      body: "",
    });
  });

  it.each([
    ["POST", post],
    ["PATCH", patch],
  ] as const)("%s는 JSON 본문과 Content-Type을 보낸다", async (method, fn) => {
    const captured: Captured[] = [];
    captureRequests(captured);

    await fn(PATH, { handle: "tomato" });

    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({
      method,
      url: `${BASE}${PATH}`,
      body: JSON.stringify({ handle: "tomato" }),
    });
    expect(captured[0]?.contentType).toContain("application/json");
  });

  it("본문 없는 post는 Content-Type을 보내지 않는다", async () => {
    const captured: Captured[] = [];
    captureRequests(captured);

    await post(PATH);

    expect(captured[0]?.body).toBe("");
    expect(captured[0]?.contentType).toBeNull();
  });

  it("FormData 본문은 JSON으로 바꾸지 않고 Content-Type도 지정하지 않는다", async () => {
    server.use(http.post(`${BASE}${PATH}`, () => HttpResponse.json({})));
    const spy = vi.spyOn(globalThis, "fetch");
    const formData = new FormData();
    formData.append("file", new Blob(["x"]), "a.jpg");

    try {
      await post(PATH, formData);

      expect(spy).toHaveBeenCalledOnce();
      const init = spy.mock.calls[0]?.[1];
      expect(init?.body).toBe(formData);
      expect(new Headers(init?.headers).has("content-type")).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });

  it("호출자가 넘긴 헤더를 함께 보낸다", async () => {
    let received: string | null = null;
    server.use(
      http.get(`${BASE}${PATH}`, ({ request }) => {
        received = request.headers.get("x-test");
        return HttpResponse.json({});
      }),
    );

    await get(PATH, { headers: { "X-Test": "1" } });

    expect(received).toBe("1");
  });
});

describe("credentials", () => {
  it.each([
    ["get", () => get(PATH)],
    ["post", () => post(PATH, {})],
    ["patch", () => patch(PATH, {})],
    ["del", () => del(PATH)],
  ] as const)("%s는 credentials: include로 fetch한다", async (_, call) => {
    const captured: Captured[] = [];
    captureRequests(captured);
    const spy = vi.spyOn(globalThis, "fetch");

    await call();

    expect(spy).toHaveBeenCalledOnce();
    expect(spy.mock.calls[0]?.[1]).toMatchObject({ credentials: "include" });
    spy.mockRestore();
  });
});

describe("성공 응답", () => {
  it("2xx JSON 본문을 파싱해 반환한다", async () => {
    server.use(
      http.get(`${BASE}${PATH}`, () =>
        HttpResponse.json({ handle: "tomato_1" }),
      ),
    );

    await expect(get<{ handle: string }>(PATH)).resolves.toEqual({
      handle: "tomato_1",
    });
  });

  it("204면 undefined를 반환한다", async () => {
    server.use(
      http.delete(
        `${BASE}${PATH}`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    );

    await expect(del(PATH)).resolves.toBeUndefined();
  });

  it("2xx이지만 본문이 비어 있으면 undefined를 반환한다", async () => {
    server.use(http.post(`${BASE}${PATH}`, () => new HttpResponse("")));

    await expect(post(PATH, {})).resolves.toBeUndefined();
  });
});

describe("실패 응답", () => {
  it("{name,message} 본문이면 ApiError(status, code, message)를 던진다", async () => {
    server.use(
      http.post(`${BASE}${PATH}`, () =>
        HttpResponse.json(
          { name: "HANDLE_DUPLICATED", message: "이미 사용 중입니다." },
          { status: 409 },
        ),
      ),
    );

    const error = await post(PATH, {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 409,
      code: "HANDLE_DUPLICATED",
      message: "이미 사용 중입니다.",
    });
  });

  it("JSON이 아닌 본문이면 UNKNOWN_ERROR를 던진다", async () => {
    server.use(
      http.get(`${BASE}${PATH}`, () =>
        HttpResponse.text("Bad Gateway", { status: 502 }),
      ),
    );

    const error = await get(PATH).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: "UNKNOWN_ERROR" });
  });

  it("fetch가 실패하면 NETWORK_ERROR를 던진다", async () => {
    server.use(http.get(`${BASE}${PATH}`, () => HttpResponse.error()));

    const error = await get(PATH).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("abort하면 AbortError가 그대로 전파된다", async () => {
    server.use(
      http.get(`${BASE}${PATH}`, () => new Promise<Response>(() => undefined)),
    );
    const controller = new AbortController();

    const pending = get(PATH, { signal: controller.signal }).catch(
      (e: unknown) => e,
    );
    controller.abort();
    const error = await pending;

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ name: "AbortError" });
  });

  it("취소 사유를 직접 넘겨도 NETWORK_ERROR로 바뀌지 않는다", async () => {
    server.use(
      http.get(`${BASE}${PATH}`, () => new Promise<Response>(() => undefined)),
    );
    const controller = new AbortController();
    const reason = new Error("사용자가 취소함");

    const pending = get(PATH, { signal: controller.signal }).catch(
      (e: unknown) => e,
    );
    controller.abort(reason);
    const error = await pending;

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toBe(reason);
  });
});

function failingBody(reason: Error): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.error(reason);
    },
  });
}

function pendingBody(): ReadableStream<Uint8Array> {
  return new ReadableStream({ start: () => undefined });
}

describe("응답 본문을 읽는 중의 실패", () => {
  it("성공 응답의 본문 읽기가 실패하면 NETWORK_ERROR를 던진다", async () => {
    server.use(
      http.get(
        `${BASE}${PATH}`,
        () => new HttpResponse(failingBody(new Error("연결 끊김"))),
      ),
    );

    const error = await get(PATH).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("성공 응답의 본문을 읽는 중 취소하면 취소 사유가 그대로 전파된다", async () => {
    server.use(
      http.get(`${BASE}${PATH}`, () => new HttpResponse(pendingBody())),
    );
    const controller = new AbortController();
    const reason = new Error("사용자가 취소함");

    const pending = get(PATH, { signal: controller.signal }).catch(
      (e: unknown) => e,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    controller.abort(reason);
    const error = await pending;

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toBe(reason);
  });

  it("오류 응답의 본문을 읽는 중 취소하면 UNKNOWN_ERROR로 바뀌지 않는다", async () => {
    server.use(
      http.get(
        `${BASE}${PATH}`,
        () => new HttpResponse(pendingBody(), { status: 500 }),
      ),
    );
    const controller = new AbortController();
    const reason = new Error("사용자가 취소함");

    const pending = get(PATH, { signal: controller.signal }).catch(
      (e: unknown) => e,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    controller.abort(reason);
    const error = await pending;

    expect(error).not.toBeInstanceOf(ApiError);
    expect(error).toBe(reason);
  });
});

describe("토큰 재발급", () => {
  const ME_PATH = "/api/members/me";
  const LOGOUT_PATH = "/api/auth/logout";
  const LOGOUT_MESSAGE = JSON.stringify({ type: "AUTH_LOGOUT" });

  const invalidToken = () =>
    HttpResponse.json(
      { name: "INVALID_TOKEN", message: "유효하지 않은 토큰입니다." },
      { status: 401 },
    );

  const errorResponse = (name: string, status: number) =>
    HttpResponse.json({ name, message: name }, { status });

  let postMessage: ReturnType<typeof vi.fn<(message: string) => void>>;

  beforeEach(() => {
    postMessage = vi.fn<(message: string) => void>();
    window.ReactNativeWebView = { postMessage };
  });

  afterEach(() => {
    delete window.ReactNativeWebView;
  });

  type Counter = { original: number; reissue: number };

  function expiredUntilReissued(
    path: string,
    reissueResponse: () => Response | Promise<Response> = () =>
      new HttpResponse(null, { status: 204 }),
  ): Counter {
    const counter: Counter = { original: 0, reissue: 0 };
    let reissued = false;
    server.use(
      http.all(`${BASE}${path}`, () => {
        counter.original += 1;
        return reissued ? HttpResponse.json({ ok: true }) : invalidToken();
      }),
      http.post(`${BASE}${AUTH_PATHS.reissue}`, async () => {
        counter.reissue += 1;
        const response = await reissueResponse();
        reissued = response.ok;
        return response;
      }),
    );
    return counter;
  }

  describe("401 재발급 성공", () => {
    it("재발급 후 원요청을 한 번 다시 보내 그 결과를 돌려준다", async () => {
      const counter = expiredUntilReissued(ME_PATH);

      await expect(get(ME_PATH)).resolves.toEqual({ ok: true });

      expect(counter).toEqual({ original: 2, reissue: 1 });
      expect(postMessage).not.toHaveBeenCalled();
    });

    it("기본 목 핸들러의 재발급(204)으로도 재시도한다", async () => {
      let calls = 0;
      server.use(
        http.get(`${BASE}${ME_PATH}`, () => {
          calls += 1;
          return calls === 1 ? invalidToken() : HttpResponse.json({ ok: true });
        }),
      );

      await expect(get(ME_PATH)).resolves.toEqual({ ok: true });
      expect(calls).toBe(2);
    });

    it("재시도에도 같은 본문, 헤더, signal을 쓴다", async () => {
      const received: { body: string; header: string | null }[] = [];
      let calls = 0;
      server.use(
        http.post(`${BASE}${ME_PATH}`, async ({ request }) => {
          calls += 1;
          received.push({
            body: await request.text(),
            header: request.headers.get("x-test"),
          });
          return calls === 1 ? invalidToken() : HttpResponse.json({ ok: true });
        }),
      );
      const controller = new AbortController();
      const spy = vi.spyOn(globalThis, "fetch");

      await post(
        ME_PATH,
        { a: 1 },
        {
          headers: { "X-Test": "1" },
          signal: controller.signal,
        },
      );

      const body = JSON.stringify({ a: 1 });
      expect(received).toEqual([
        { body, header: "1" },
        { body, header: "1" },
      ]);
      const originalCalls = spy.mock.calls.filter(
        ([url]) => url === `${BASE}${ME_PATH}`,
      );
      expect(originalCalls).toHaveLength(2);
      for (const [, init] of originalCalls) {
        expect(init).toMatchObject({
          signal: controller.signal,
          credentials: "include",
        });
      }
      spy.mockRestore();
    });

    it("재시도도 401이면 다시 재발급하지 않고 그 401을 던진다", async () => {
      const counter: Counter = { original: 0, reissue: 0 };
      server.use(
        http.get(`${BASE}${ME_PATH}`, () => {
          counter.original += 1;
          return invalidToken();
        }),
        http.post(`${BASE}${AUTH_PATHS.reissue}`, () => {
          counter.reissue += 1;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 401, code: "INVALID_TOKEN" });
      expect(counter).toEqual({ original: 2, reissue: 1 });
      expect(postMessage).not.toHaveBeenCalled();
    });

    it("401이 아닌 오류는 재발급하지 않는다", async () => {
      let reissue = 0;
      server.use(
        http.get(`${BASE}${ME_PATH}`, () => errorResponse("FORBIDDEN", 403)),
        http.post(`${BASE}${AUTH_PATHS.reissue}`, () => {
          reissue += 1;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      await expect(get(ME_PATH)).rejects.toMatchObject({ status: 403 });
      expect(reissue).toBe(0);
    });
  });

  describe("재발급 4xx 실패", () => {
    it.each([
      ["REFRESH_TOKEN_NOT_FOUND", 401],
      ["INVALID_REFRESH_TOKEN", 401],
      ["MISSING_COOKIE", 400],
      ["MEMBER_NOT_FOUND", 404],
    ] as const)(
      "%s(%i)면 AUTH_LOGOUT을 보내고 원요청의 401을 던진다",
      async (name, status) => {
        const counter = expiredUntilReissued(ME_PATH, () =>
          errorResponse(name, status),
        );

        const error = await get(ME_PATH).catch((e: unknown) => e);

        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 401, code: "INVALID_TOKEN" });
        expect(counter).toEqual({ original: 1, reissue: 1 });
        expect(postMessage).toHaveBeenCalledOnce();
        expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
      },
    );

    it("앱 밖이면 AUTH_LOGOUT을 보내지 않고 401을 던진다", async () => {
      delete window.ReactNativeWebView;
      expiredUntilReissued(ME_PATH, () =>
        errorResponse("REFRESH_TOKEN_NOT_FOUND", 401),
      );

      await expect(get(ME_PATH)).rejects.toMatchObject({
        status: 401,
        code: "INVALID_TOKEN",
      });
      expect(postMessage).not.toHaveBeenCalled();
    });
  });

  describe("재발급 네트워크 오류·5xx 실패", () => {
    it("5xx면 AUTH_LOGOUT을 보내지 않고 재발급 오류를 던진다", async () => {
      const counter = expiredUntilReissued(ME_PATH, () =>
        errorResponse("INTERNAL_SERVER_ERROR", 500),
      );

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        status: 500,
        code: "INTERNAL_SERVER_ERROR",
      });
      expect(counter).toEqual({ original: 1, reissue: 1 });
      expect(postMessage).not.toHaveBeenCalled();
    });

    it("네트워크 오류면 AUTH_LOGOUT을 보내지 않고 NETWORK_ERROR를 던진다", async () => {
      expiredUntilReissued(ME_PATH, () => HttpResponse.error());

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
      expect(postMessage).not.toHaveBeenCalled();
    });
  });

  describe("동시 401", () => {
    function gate() {
      let open: () => void = () => undefined;
      const opened = new Promise<void>((resolve) => {
        open = resolve;
      });
      return { opened, open };
    }

    it("재발급은 한 번만 하고 결과를 공유한다", async () => {
      const reissueGate = gate();
      const counter = expiredUntilReissued(ME_PATH, async () => {
        await reissueGate.opened;
        return new HttpResponse(null, { status: 204 });
      });

      const pending = Promise.all([get(ME_PATH), get(ME_PATH), get(ME_PATH)]);
      await vi.waitFor(() => expect(counter.reissue).toBe(1));
      await vi.waitFor(() => expect(counter.original).toBe(3));
      reissueGate.open();

      await expect(pending).resolves.toEqual([
        { ok: true },
        { ok: true },
        { ok: true },
      ]);
      expect(counter).toEqual({ original: 6, reissue: 1 });
    });

    it("공유한 재발급이 4xx로 실패하면 AUTH_LOGOUT은 한 번만 보낸다", async () => {
      const reissueGate = gate();
      const counter = expiredUntilReissued(ME_PATH, async () => {
        await reissueGate.opened;
        return errorResponse("INVALID_REFRESH_TOKEN", 401);
      });

      const pending = Promise.allSettled([get(ME_PATH), get(ME_PATH)]);
      await vi.waitFor(() => expect(counter.original).toBe(2));
      reissueGate.open();
      const results = await pending;

      for (const result of results) {
        expect(result).toMatchObject({
          status: "rejected",
          reason: { status: 401, code: "INVALID_TOKEN" },
        });
      }
      expect(counter.reissue).toBe(1);
      expect(postMessage).toHaveBeenCalledOnce();
    });

    it("재발급이 끝나면 공유 상태를 비워 다음 401에서 다시 재발급한다", async () => {
      const counter = expiredUntilReissued(ME_PATH, () =>
        errorResponse("INTERNAL_SERVER_ERROR", 500),
      );

      await expect(get(ME_PATH)).rejects.toMatchObject({ status: 500 });
      await expect(get(ME_PATH)).rejects.toMatchObject({ status: 500 });

      expect(counter.reissue).toBe(2);
    });

    it("재발급을 기다리는 중 취소하면 그 요청만 취소 사유로 끝난다", async () => {
      const reissueGate = gate();
      const counter = expiredUntilReissued(ME_PATH, async () => {
        await reissueGate.opened;
        return new HttpResponse(null, { status: 204 });
      });
      const controller = new AbortController();
      const reason = new Error("사용자가 취소함");

      const aborted = get(ME_PATH, { signal: controller.signal }).catch(
        (e: unknown) => e,
      );
      const other = get(ME_PATH);
      await vi.waitFor(() => expect(counter.original).toBe(2));
      await vi.waitFor(() => expect(counter.reissue).toBe(1));
      controller.abort(reason);

      expect(await aborted).toBe(reason);
      reissueGate.open();
      await expect(other).resolves.toEqual({ ok: true });
      expect(counter).toEqual({ original: 3, reissue: 1 });
    });
  });

  describe("재발급 대상 경로", () => {
    it.each([
      AUTH_PATHS.kakaoLogin,
      AUTH_PATHS.appleLogin,
      AUTH_PATHS.naverLogin,
      AUTH_PATHS.reissue,
    ])("%s의 401은 재발급하지 않는다", async (path) => {
      let reissue = 0;
      server.use(
        http.post(`${BASE}${path}`, () => {
          if (path === AUTH_PATHS.reissue) {
            reissue += 1;
          }
          return errorResponse("INVALID_KAKAO_TOKEN", 401);
        }),
        http.post(`${BASE}${AUTH_PATHS.reissue}`, () => {
          reissue += 1;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      const error = await post(path, {}).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 401 });
      expect(reissue).toBe(path === AUTH_PATHS.reissue ? 1 : 0);
      expect(postMessage).not.toHaveBeenCalled();
    });

    it("쿼리 문자열이 붙어도 제외 경로로 본다", async () => {
      let reissue = 0;
      server.use(
        http.post(`${BASE}${AUTH_PATHS.kakaoLogin}`, () =>
          errorResponse("INVALID_KAKAO_TOKEN", 401),
        ),
        http.post(`${BASE}${AUTH_PATHS.reissue}`, () => {
          reissue += 1;
          return new HttpResponse(null, { status: 204 });
        }),
      );

      await expect(
        post(`${AUTH_PATHS.kakaoLogin}?from=test`, {}),
      ).rejects.toMatchObject({ status: 401 });
      expect(reissue).toBe(0);
    });

    it("로그아웃(C-7)의 401은 재발급 후 다시 보낸다", async () => {
      const counter = expiredUntilReissued(LOGOUT_PATH);

      await expect(post(LOGOUT_PATH)).resolves.toEqual({ ok: true });
      expect(counter).toEqual({ original: 2, reissue: 1 });
    });
  });

  describe("세션 종료 식별", () => {
    it.each([
      ["REFRESH_TOKEN_NOT_FOUND", 401],
      ["MISSING_COOKIE", 400],
      ["MEMBER_NOT_FOUND", 404],
    ] as const)(
      "재발급이 %s(%i)로 실패하면 세션 종료 오류를 던진다",
      async (name, status) => {
        expiredUntilReissued(ME_PATH, () => errorResponse(name, status));

        const error = await get(ME_PATH).catch((e: unknown) => e);

        expect(isSessionEnded(error)).toBe(true);
        expect(error).toBeInstanceOf(ApiError);
        expect(error).toMatchObject({ status: 401, code: "INVALID_TOKEN" });
      },
    );

    it("재발급 성공 후 재시도도 401이면 세션 종료 오류를 던진다", async () => {
      server.use(http.get(`${BASE}${ME_PATH}`, () => invalidToken()));

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(isSessionEnded(error)).toBe(true);
      expect(error).toMatchObject({ status: 401, code: "INVALID_TOKEN" });
    });

    it("로그아웃(C-7)이 재발급 4xx로 끝나도 세션 종료 오류를 던진다", async () => {
      expiredUntilReissued(LOGOUT_PATH, () =>
        errorResponse("INVALID_REFRESH_TOKEN", 401),
      );

      const error = await post(LOGOUT_PATH).catch((e: unknown) => e);

      expect(isSessionEnded(error)).toBe(true);
    });

    it("재발급이 5xx로 실패하면 세션 종료 오류가 아니다", async () => {
      expiredUntilReissued(ME_PATH, () =>
        errorResponse("INTERNAL_SERVER_ERROR", 500),
      );

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toMatchObject({ status: 500 });
      expect(isSessionEnded(error)).toBe(false);
    });

    it("재발급이 네트워크 오류로 실패하면 세션 종료 오류가 아니다", async () => {
      expiredUntilReissued(ME_PATH, () => HttpResponse.error());

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
      expect(isSessionEnded(error)).toBe(false);
    });

    it("재발급 성공 후 재시도가 5xx면 세션 종료 오류가 아니다", async () => {
      let calls = 0;
      server.use(
        http.get(`${BASE}${ME_PATH}`, () => {
          calls += 1;
          return calls === 1
            ? invalidToken()
            : errorResponse("INTERNAL_SERVER_ERROR", 500);
        }),
      );

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(error).toMatchObject({ status: 500 });
      expect(isSessionEnded(error)).toBe(false);
    });

    it.each([
      AUTH_PATHS.kakaoLogin,
      AUTH_PATHS.appleLogin,
      AUTH_PATHS.naverLogin,
      AUTH_PATHS.reissue,
    ])(
      "재발급 대상이 아닌 %s의 401은 세션 종료 오류가 아니다",
      async (path) => {
        server.use(
          http.post(`${BASE}${path}`, () =>
            errorResponse("INVALID_KAKAO_TOKEN", 401),
          ),
        );

        const error = await post(path, {}).catch((e: unknown) => e);

        expect(error).toMatchObject({ status: 401 });
        expect(isSessionEnded(error)).toBe(false);
      },
    );

    it("401이 아닌 오류는 세션 종료 오류가 아니다", async () => {
      server.use(
        http.get(`${BASE}${ME_PATH}`, () => errorResponse("FORBIDDEN", 403)),
      );

      const error = await get(ME_PATH).catch((e: unknown) => e);

      expect(isSessionEnded(error)).toBe(false);
    });
  });
});
