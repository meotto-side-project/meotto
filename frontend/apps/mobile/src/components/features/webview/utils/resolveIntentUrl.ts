const INTENT_PREFIX = "intent://";
const INTENT_FRAGMENT_START = "#Intent;";
const INTENT_FRAGMENT_END = ";end";
const PACKAGE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;
// intent:// 경로는 카카오톡 공유용으로만 열어 둔다. 그 밖의 스킴(tel, sms 등)은 앱으로 열지 않는다.
const ALLOWED_APP_SCHEMES = new Set(["kakaolink", "kakaotalk"]);
const WEB_URL_PATTERN = /^https?:\/\//i;

export type ResolvedIntentUrl = {
  appUrl: string | null;
  packageName: string | null;
  fallbackUrl: string | null;
};

export function isIntentUrl(url: string): boolean {
  return url.toLowerCase().startsWith(INTENT_PREFIX);
}

function decode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

// 형식: intent://HOST/PATH?QUERY#Intent;scheme=S;package=P;S.browser_fallback_url=ENC;end
export function resolveIntentUrl(url: string): ResolvedIntentUrl | null {
  if (!isIntentUrl(url)) {
    return null;
  }
  const fragmentStart = url.indexOf(INTENT_FRAGMENT_START);
  if (fragmentStart === -1) {
    return null;
  }
  const fragment = url.slice(fragmentStart + INTENT_FRAGMENT_START.length - 1);
  if (!fragment.endsWith(INTENT_FRAGMENT_END)) {
    return null;
  }

  const params = new Map<string, string>();
  for (const entry of fragment
    .slice(0, -INTENT_FRAGMENT_END.length)
    .split(";")) {
    const separator = entry.indexOf("=");
    if (separator > 0) {
      params.set(entry.slice(0, separator), entry.slice(separator + 1));
    }
  }

  const scheme = params.get("scheme")?.toLowerCase();
  const target = url.slice(INTENT_PREFIX.length, fragmentStart);
  const appUrl =
    scheme && ALLOWED_APP_SCHEMES.has(scheme) ? `${scheme}://${target}` : null;

  const packageParam = params.get("package");
  const packageName =
    packageParam && PACKAGE_NAME_PATTERN.test(packageParam)
      ? packageParam
      : null;

  // Chrome처럼 http(s) 대체 URL만 받는다. 임의 스킴을 외부로 열지 않기 위해서다.
  const fallbackParam = params.get("S.browser_fallback_url");
  const decodedFallback = fallbackParam ? decode(fallbackParam) : null;
  const fallbackUrl =
    decodedFallback && WEB_URL_PATTERN.test(decodedFallback)
      ? decodedFallback
      : null;

  if (!appUrl && !packageName && !fallbackUrl) {
    return null;
  }
  return { appUrl, packageName, fallbackUrl };
}
