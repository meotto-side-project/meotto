export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export const NETWORK_ERROR_CODE = "NETWORK_ERROR";
export const UNKNOWN_ERROR_CODE = "UNKNOWN_ERROR";

// 재발급까지 거친 뒤에도 401로 끝난 요청. 소셜 로그인처럼 재발급 대상이 아닌 경로의 401은 세션 종료가 아니라서 구분한다.
export class SessionEndedError extends ApiError {
  constructor(code: string, message: string) {
    super(401, code, message);
    this.name = "SessionEndedError";
  }
}

export function isSessionEnded(error: unknown): error is SessionEndedError {
  return error instanceof SessionEndedError;
}
