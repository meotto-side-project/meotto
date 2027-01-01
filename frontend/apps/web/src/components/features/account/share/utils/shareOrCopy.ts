import { copyText } from "./copyText";

export type ShareResult = "shared" | "cancelled" | "copied" | "copy-failed";

// DOMException은 환경에 따라 Error를 상속하지 않을 수 있어 name만 본다.
const isAbortError = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "name" in error &&
  error.name === "AbortError";

// 공유 시트를 지원하지 않는 브라우저나 공유가 실패한 경우에는 링크 복사로 대신한다.
// text가 있으면 공유 시트에는 text와 url을 함께 넘기고, 복사할 때는 두 줄로 붙인다.
export const shareOrCopy = async (
  url: string,
  text?: string,
): Promise<ShareResult> => {
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share(text ? { text, url } : { url });
      return "shared";
    } catch (error) {
      if (isAbortError(error)) return "cancelled";
    }
  }

  return (await copyText(text ? `${text}\n${url}` : url))
    ? "copied"
    : "copy-failed";
};
