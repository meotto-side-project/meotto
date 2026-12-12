import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createSessionEndHandler } from "./createSessionEndHandler";

const LOGIN_PATH = "/login";
const LOGOUT_MESSAGE = JSON.stringify({ type: "AUTH_LOGOUT" });

let postMessage: ReturnType<typeof vi.fn<(message: string) => void>>;
let pathname: string;
const replace = vi.fn<(path: string) => void>();
const clearCache = vi.fn<() => void>();

const createHandler = () =>
  createSessionEndHandler({
    loginPath: LOGIN_PATH,
    getPathname: () => pathname,
    replace,
    clearCache,
  });

beforeEach(() => {
  postMessage = vi.fn<(message: string) => void>();
  window.ReactNativeWebView = { postMessage };
  pathname = "/";
  replace.mockClear();
  clearCache.mockClear();
});

afterEach(() => {
  delete window.ReactNativeWebView;
});

describe("세션 종료", () => {
  it("앱에 AUTH_LOGOUT을 보내고 로그인 화면으로 replace 이동한다", () => {
    createHandler().endSession();

    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
    expect(replace).toHaveBeenCalledOnce();
    expect(replace).toHaveBeenCalledWith(LOGIN_PATH);
  });

  it("여러 요청이 동시에 끝나도 이동은 한 번만 한다", () => {
    const handler = createHandler();

    handler.endSession();
    handler.endSession();
    handler.endSession();

    expect(replace).toHaveBeenCalledOnce();
  });

  it("이미 로그인 화면이면 이동하지 않고 캐시만 비운다", () => {
    pathname = LOGIN_PATH;

    createHandler().endSession();

    expect(postMessage).toHaveBeenCalledWith(LOGOUT_MESSAGE);
    expect(replace).not.toHaveBeenCalled();
    expect(clearCache).toHaveBeenCalledOnce();
  });

  it("떠나는 화면이 남아 있는 동안에는 캐시를 비우지 않고, 화면이 바뀐 뒤 비운다", () => {
    const handler = createHandler();

    handler.endSession();
    expect(clearCache).not.toHaveBeenCalled();

    pathname = LOGIN_PATH;
    handler.onNavigated();
    expect(clearCache).toHaveBeenCalledOnce();
  });

  it("세션 종료 없이 화면이 바뀌면 캐시를 비우지 않는다", () => {
    createHandler().onNavigated();

    expect(clearCache).not.toHaveBeenCalled();
  });

  it("이동을 마친 뒤 다시 로그인해 세션이 끝나면 또 이동한다", () => {
    const handler = createHandler();

    handler.endSession();
    pathname = LOGIN_PATH;
    handler.onNavigated();
    pathname = "/";
    handler.onNavigated();
    handler.endSession();

    expect(replace).toHaveBeenCalledTimes(2);
  });

  it("앱 밖에서도 로그인 화면으로 이동한다", () => {
    delete window.ReactNativeWebView;

    createHandler().endSession();

    expect(replace).toHaveBeenCalledWith(LOGIN_PATH);
  });
});
