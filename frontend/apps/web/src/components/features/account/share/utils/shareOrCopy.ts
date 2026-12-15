import { copyText } from "./copyText";

export type ShareResult = "shared" | "cancelled" | "copied" | "copy-failed";

// DOMException은 환경에 따라 Error를 상속하지 않을 수 있어 name만 본다.
const isAbortError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  error.name === "AbortError";

// 공유 시트를 지원하지 않는 브라우저나 공유가 실패한 경우에는 링크 복사로 대신한다.
export const shareOrCopy = async (url: string): Promise<ShareResult> => {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({ url });
      return "shared";
    } catch (error) {
      if (isAbortError(error)) return "cancelled";
    }
  }

  return (await copyText(url)) ? "copied" : "copy-failed";
};
