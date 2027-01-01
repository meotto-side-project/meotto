import { isSameOrigin } from "@/components/features/webview/utils/url";

// 웹뷰 안에서 같은 origin 주소로만 이동한다. 끝의 true는 iOS injectJavaScript가 값을 돌려받지 못해 나는 경고를 막는다.
export function buildNavigationScript(
  origin: string,
  path: string,
): string | null {
  const url = `${origin}${path}`;
  if (!path.startsWith("/") || !isSameOrigin(url, origin)) {
    return null;
  }
  return `window.location.assign(${JSON.stringify(url)});true;`;
}
