import { notifyNativeLogout } from "@/lib/bridge/notifyNativeLogout";

import { type ApiError, SessionEndedError } from "./ApiError";
import { AUTH_PATHS, NO_REISSUE_PATHS } from "./authPaths";
import { networkError, parseError } from "./parseError";

type RequestOptions = {
  signal?: AbortSignal;
  headers?: HeadersInit;
};

type ReissueResult = "reissued" | "session-ended";

let pendingReissue: Promise<ReissueResult> | null = null;

function getBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "";
}

// FormData는 브라우저가 boundary를 포함한 Content-Type을 채우도록 그대로 보낸다.
function toRequestBody(body: unknown): BodyInit | undefined {
  if (body === undefined) {
    return undefined;
  }
  if (body instanceof FormData) {
    return body;
  }
  return JSON.stringify(body);
}

async function send(
  method: string,
  path: string,
  body: unknown,
  options: RequestOptions,
): Promise<Response> {
  const headers = new Headers(options.headers);
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  try {
    return await fetch(`${getBaseUrl()}${path}`, {
      method,
      headers,
      body: toRequestBody(body),
      credentials: "include",
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }
    throw networkError();
  }
}

async function reissue(): Promise<ReissueResult> {
  const response = await send("POST", AUTH_PATHS.reissue, undefined, {});
  if (response.ok) {
    return "reissued";
  }
  const error = await parseError(response);
  if (error.status >= 400 && error.status < 500) {
    notifyNativeLogout();
    return "session-ended";
  }
  throw error;
}

// 동시에 401을 받은 요청들이 재발급을 한 번만 하도록 진행 중인 재발급을 공유한다.
function reissueOnce(): Promise<ReissueResult> {
  pendingReissue ??= reissue().finally(() => {
    pendingReissue = null;
  });
  return pendingReissue;
}

// 공유 재발급은 한 호출자의 취소로 끊으면 안 되므로, 기다리는 쪽만 취소에 반응한다.
function waitUnlessAborted<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) {
    return promise;
  }
  if (signal.aborted) {
    return Promise.reject(signal.reason);
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
    promise
      .then(resolve, reject)
      .finally(() => signal.removeEventListener("abort", onAbort));
  });
}

function toSessionEnded(error: ApiError): SessionEndedError {
  return new SessionEndedError(error.code, error.message);
}

function canReissue(path: string): boolean {
  const [pathname = path] = path.split("?");
  return !NO_REISSUE_PATHS.has(pathname);
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<T> {
  let response = await send(method, path, body, options);

  if (response.status === 401 && canReissue(path)) {
    const unauthorized = await parseError(response, options.signal);
    const result = await waitUnlessAborted(reissueOnce(), options.signal);
    if (result === "session-ended") {
      throw toSessionEnded(unauthorized);
    }
    response = await send(method, path, body, options);
    if (response.status === 401) {
      throw toSessionEnded(await parseError(response, options.signal));
    }
  }

  if (!response.ok) {
    throw await parseError(response, options.signal);
  }

  if (
    response.status === 204 ||
    response.headers.get("content-length") === "0"
  ) {
    return undefined as T;
  }

  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    if (options.signal?.aborted) {
      throw error;
    }
    throw networkError();
  }

  return (text === "" ? undefined : JSON.parse(text)) as T;
}

export function get<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>("GET", path, undefined, options);
}

export function post<T>(
  path: string,
  body?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return request<T>("POST", path, body, options);
}

export function patch<T>(
  path: string,
  body?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return request<T>("PATCH", path, body, options);
}

export function del<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>("DELETE", path, undefined, options);
}
