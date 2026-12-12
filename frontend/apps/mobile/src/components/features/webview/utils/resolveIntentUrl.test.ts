import {
  isIntentUrl,
  resolveIntentUrl,
} from "@/components/features/webview/utils/resolveIntentUrl";

const FALLBACK = "https://sharer.kakao.com/talk/friends/picker/link?app_key=x";
const ENCODED_FALLBACK = encodeURIComponent(FALLBACK);

function intentUrl(fragment: string, target = "send?appkey=x"): string {
  return `intent://${target}#Intent;${fragment}`;
}

describe("isIntentUrl", () => {
  it("intent:// 로 시작하면 대소문자와 상관없이 true다", () => {
    expect(isIntentUrl("intent://send")).toBe(true);
    expect(isIntentUrl("INTENT://send")).toBe(true);
  });

  it("다른 스킴이면 false다", () => {
    expect(isIntentUrl("https://meotto.app")).toBe(false);
    expect(isIntentUrl("kakaolink://send")).toBe(false);
  });
});

describe("resolveIntentUrl", () => {
  it("카카오톡 공유 intent를 앱 URL, 패키지, 대체 URL로 풀어낸다", () => {
    const url = intentUrl(
      `scheme=kakaolink;package=com.kakao.talk;S.browser_fallback_url=${ENCODED_FALLBACK};end`,
    );

    expect(resolveIntentUrl(url)).toEqual({
      appUrl: "kakaolink://send?appkey=x",
      packageName: "com.kakao.talk",
      fallbackUrl: FALLBACK,
    });
  });

  it("kakaotalk 스킴도 앱 URL로 연다", () => {
    const url = intentUrl("scheme=kakaotalk;package=com.kakao.talk;end");

    expect(resolveIntentUrl(url)?.appUrl).toBe("kakaotalk://send?appkey=x");
  });

  it("스킴 비교는 대소문자를 가리지 않는다", () => {
    const url = intentUrl("scheme=KakaoLink;end");

    expect(resolveIntentUrl(url)?.appUrl).toBe("kakaolink://send?appkey=x");
  });

  it.each(["tel", "sms", "market", "javascript"])(
    "허용하지 않은 스킴(%s)은 appUrl이 null이다",
    (scheme) => {
      const url = intentUrl(
        `scheme=${scheme};package=com.kakao.talk;S.browser_fallback_url=${ENCODED_FALLBACK};end`,
        "01012345678",
      );

      expect(resolveIntentUrl(url)).toEqual({
        appUrl: null,
        packageName: "com.kakao.talk",
        fallbackUrl: FALLBACK,
      });
    },
  );

  it("허용하지 않은 스킴만 있으면 null이다", () => {
    expect(resolveIntentUrl(intentUrl("scheme=tel;end", "01012345678"))).toBe(
      null,
    );
  });

  it("intent:// 가 아니면 null이다", () => {
    expect(resolveIntentUrl("https://meotto.app/board")).toBe(null);
  });

  it("#Intent; 조각이 없으면 null이다", () => {
    expect(resolveIntentUrl("intent://send?appkey=x")).toBe(null);
  });

  it(";end 가 없으면 null이다", () => {
    const url = intentUrl(
      `scheme=kakaolink;package=com.kakao.talk;S.browser_fallback_url=${ENCODED_FALLBACK}`,
    );

    expect(resolveIntentUrl(url)).toBe(null);
  });

  it("대체 URL의 퍼센트 인코딩이 잘못되면(%ZZ) 대체 URL만 버린다", () => {
    const url = intentUrl(
      "scheme=kakaolink;S.browser_fallback_url=https%3A%2F%2Fexample.com%2F%ZZ;end",
    );

    expect(resolveIntentUrl(url)).toEqual({
      appUrl: "kakaolink://send?appkey=x",
      packageName: null,
      fallbackUrl: null,
    });
  });

  it("잘못 인코딩된 대체 URL만 있으면 null이다", () => {
    const url = intentUrl("S.browser_fallback_url=%ZZ;end");

    expect(resolveIntentUrl(url)).toBe(null);
  });

  it.each([
    "javascript:alert(1)",
    "file:///etc/passwd",
    "intent://evil#Intent;end",
    "kakaolink://send",
  ])("http(s)가 아닌 대체 URL(%s)은 버린다", (fallback) => {
    const url = intentUrl(
      `scheme=kakaolink;S.browser_fallback_url=${encodeURIComponent(fallback)};end`,
    );

    expect(resolveIntentUrl(url)?.fallbackUrl).toBe(null);
  });

  it("http(s)가 아닌 대체 URL만 있으면 null이다", () => {
    const url = intentUrl(
      `S.browser_fallback_url=${encodeURIComponent("javascript:alert(1)")};end`,
    );

    expect(resolveIntentUrl(url)).toBe(null);
  });

  it("http 대체 URL은 허용한다", () => {
    const url = intentUrl(
      `S.browser_fallback_url=${encodeURIComponent("http://example.com")};end`,
    );

    expect(resolveIntentUrl(url)?.fallbackUrl).toBe("http://example.com");
  });

  it.each(["com", "1com.kakao", "com.kakao-talk", "com..kakao", "../evil"])(
    "형식에 맞지 않는 패키지 이름(%s)은 버린다",
    (packageName) => {
      const url = intentUrl(`scheme=kakaolink;package=${packageName};end`);

      expect(resolveIntentUrl(url)?.packageName).toBe(null);
    },
  );
});
