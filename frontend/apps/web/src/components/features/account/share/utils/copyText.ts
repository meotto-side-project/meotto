// 웹뷰나 비보안 컨텍스트(http)에서는 navigator.clipboard가 없거나 거부될 수 있어
// 숨긴 textarea와 execCommand("copy")로 한 번 더 시도한다.
const copyWithTextarea = (text: string): boolean => {
  if (typeof document.execCommand !== "function") return false;

  const previousFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.className = "pointer-events-none fixed top-0 left-0 opacity-0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    previousFocus?.focus();
  }
};

export const copyText = async (text: string): Promise<boolean> => {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 폴백으로 넘어간다.
    }
  }

  return copyWithTextarea(text);
};
