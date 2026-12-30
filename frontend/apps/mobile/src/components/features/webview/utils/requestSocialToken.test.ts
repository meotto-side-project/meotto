import * as AppleAuthentication from "expo-apple-authentication";
import { Platform } from "react-native";

import { requestSocialToken } from "@/components/features/webview/utils/requestSocialToken";

jest.mock("expo-apple-authentication", () => ({
  isAvailableAsync: jest.fn(),
  signInAsync: jest.fn(),
}));
jest.mock("@react-native-seoul/kakao-login", () => ({ login: jest.fn() }));
jest.mock("@react-native-seoul/naver-login", () => ({
  __esModule: true,
  default: { initialize: jest.fn(), login: jest.fn() },
}));
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { scheme: "meotto" } },
}));
jest.mock("@/lib/config/env", () => ({
  kakaoNativeAppKey: "kakao-key",
  naverClientId: "naver-id",
  naverClientSecret: "naver-secret",
  naverAppName: "MEOTTO",
}));

const isAvailableAsync = jest.mocked(AppleAuthentication.isAvailableAsync);
const signInAsync = jest.mocked(AppleAuthentication.signInAsync);

describe("requestSocialToken (apple)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.replaceProperty(Platform, "OS", "ios");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("iOS에서 identityToken을 받으면 success로 답한다", async () => {
    isAvailableAsync.mockResolvedValue(true);
    signInAsync.mockResolvedValue({
      identityToken: "apple-jwt",
    } as AppleAuthentication.AppleAuthenticationCredential);

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "success",
      token: "apple-jwt",
    });
  });

  it("사용자가 취소하면 cancelled로 답한다", async () => {
    isAvailableAsync.mockResolvedValue(true);
    signInAsync.mockRejectedValue(
      Object.assign(new Error("The user canceled the authorization attempt"), {
        code: "ERR_REQUEST_CANCELED",
      }),
    );

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "cancelled",
    });
  });

  it("취소가 아닌 오류는 error로 답한다", async () => {
    isAvailableAsync.mockResolvedValue(true);
    signInAsync.mockRejectedValue(
      Object.assign(new Error("failed"), { code: "ERR_REQUEST_FAILED" }),
    );

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "error",
    });
  });

  it("Apple 로그인을 쓸 수 없는 기기는 시스템 창 없이 unavailable로 답한다", async () => {
    isAvailableAsync.mockResolvedValue(false);

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "unavailable",
    });
    expect(signInAsync).not.toHaveBeenCalled();
  });

  it("identityToken이 null이면 error로 답한다", async () => {
    isAvailableAsync.mockResolvedValue(true);
    signInAsync.mockResolvedValue({
      identityToken: null,
    } as AppleAuthentication.AppleAuthenticationCredential);

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "error",
    });
  });

  it("Android에서는 SDK를 부르지 않고 unavailable로 답한다", async () => {
    jest.replaceProperty(Platform, "OS", "android");

    await expect(requestSocialToken("apple")).resolves.toEqual({
      provider: "apple",
      status: "unavailable",
    });
    expect(isAvailableAsync).not.toHaveBeenCalled();
    expect(signInAsync).not.toHaveBeenCalled();
  });
});
