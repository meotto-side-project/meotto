import {
  resolveFirstNotificationPath,
  resolveNotificationPath,
} from "@/components/features/webview/utils/resolveNotificationPath";

describe("resolveNotificationPath", () => {
  it("stamp는 FCM 문자열 stampId로 새 토마토 화면 경로를 만든다", () => {
    expect(resolveNotificationPath({ type: "stamp", stampId: "12" })).toBe(
      "/new-letters?stampId=12",
    );
  });

  it("stamp는 숫자 stampId도 받는다", () => {
    expect(resolveNotificationPath({ type: "stamp", stampId: 7 })).toBe(
      "/new-letters?stampId=7",
    );
  });

  it("home은 홈 경로다", () => {
    expect(resolveNotificationPath({ type: "home" })).toBe("/");
  });

  it.each([
    ["0", "0"],
    ["음수", -3],
    ["음수 문자열", "-3"],
    ["소수", 1.5],
    ["소수 문자열", "1.5"],
    ["문자", "abc"],
    ["앞에 0이 붙은 문자열", "012"],
    ["빈 문자열", ""],
    ["누락", undefined],
  ])("stampId가 %s면 무시한다", (_label, stampId) => {
    expect(resolveNotificationPath({ type: "stamp", stampId })).toBeNull();
  });

  it("모르는 type은 무시한다", () => {
    expect(resolveNotificationPath({ type: "poke", friendId: "1" })).toBeNull();
    expect(resolveNotificationPath({ stampId: "1" })).toBeNull();
  });

  it.each([null, undefined, "stamp", 1])(
    "객체가 아니면(%p) 무시한다",
    (data) => {
      expect(resolveNotificationPath(data)).toBeNull();
    },
  );
});

describe("resolveFirstNotificationPath", () => {
  it("경로가 나오는 첫 데이터를 쓴다", () => {
    expect(
      resolveFirstNotificationPath([
        {},
        { type: "stamp", stampId: "3" },
        { type: "home" },
      ]),
    ).toBe("/new-letters?stampId=3");
  });

  it("모두 잘못되면 null이다", () => {
    expect(resolveFirstNotificationPath([undefined, { type: "x" }])).toBeNull();
  });
});
