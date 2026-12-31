import { PermissionStatus } from "expo";
import {
  getPermissionsAsync,
  type NotificationPermissionsStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from "expo-notifications";
import { Platform } from "react-native";

import { requestPushToken } from "@/components/features/webview/utils/requestPushToken";

let mockFirebaseEnabled = true;
let mockIsDevice = true;
const mockGetToken = jest.fn<Promise<string>, [unknown]>();

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return { extra: { firebaseEnabled: mockFirebaseEnabled } };
    },
  },
}));

jest.mock("expo-device", () => ({
  __esModule: true,
  get isDevice() {
    return mockIsDevice;
  },
}));

jest.mock("expo-notifications", () => ({
  ...jest.requireActual("expo-notifications"),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

jest.mock("@/lib/firebase/loadMessaging", () => ({
  loadMessaging: () =>
    Promise.resolve({
      getMessaging: () => "messaging",
      getToken: (messaging: unknown) => mockGetToken(messaging),
    }),
}));

const mockedGetPermissions = jest.mocked(getPermissionsAsync);
const mockedRequestPermissions = jest.mocked(requestPermissionsAsync);
const mockedSetChannel = jest.mocked(setNotificationChannelAsync);

function permission(
  granted: boolean,
  canAskAgain = true,
  status = granted ? PermissionStatus.GRANTED : PermissionStatus.UNDETERMINED,
): NotificationPermissionsStatus {
  return {
    status,
    granted,
    canAskAgain,
    expires: "never",
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFirebaseEnabled = true;
  mockIsDevice = true;
  mockGetToken.mockResolvedValue("fcm-token");
  mockedSetChannel.mockResolvedValue(null);
});

describe("requestPushToken", () => {
  it("Firebase가 꺼진 빌드면 권한을 묻지 않고 unavailable이다", async () => {
    mockFirebaseEnabled = false;

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "unavailable",
    });
    expect(mockedGetPermissions).not.toHaveBeenCalled();
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("에뮬레이터·시뮬레이터면 unavailable이다", async () => {
    mockIsDevice = false;

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "unavailable",
    });
    expect(mockedGetPermissions).not.toHaveBeenCalled();
  });

  it("이미 허용했으면 다시 묻지 않고 토큰을 보낸다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(true));

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "granted",
      token: "fcm-token",
    });
    expect(mockedRequestPermissions).not.toHaveBeenCalled();
    expect(mockGetToken).toHaveBeenCalledWith("messaging");
  });

  it("아직 묻지 않았고 prompt면 권한을 요청해 허용되면 토큰을 보낸다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(false));
    mockedRequestPermissions.mockResolvedValue(permission(true));

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "granted",
      token: "fcm-token",
    });
    expect(mockedRequestPermissions).toHaveBeenCalledTimes(1);
  });

  it("요청했는데 거부하면 denied이고 토큰을 받지 않는다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(false));
    mockedRequestPermissions.mockResolvedValue(
      permission(false, false, PermissionStatus.DENIED),
    );

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "denied",
    });
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("요청했는데 창을 닫아 아직 미결정으로 남아도 물어본 뒤라 denied다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(false));
    mockedRequestPermissions.mockResolvedValue(permission(false));

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "denied",
    });
  });

  it("prompt가 false이고 아직 정하지 않았으면 권한 창 없이 unavailable이다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(false));

    await expect(requestPushToken({ prompt: false })).resolves.toEqual({
      status: "unavailable",
    });
    expect(mockedRequestPermissions).not.toHaveBeenCalled();
    expect(mockGetToken).not.toHaveBeenCalled();
  });

  it("prompt가 false이고 이미 거절했으면 denied다", async () => {
    mockedGetPermissions.mockResolvedValue(
      permission(false, true, PermissionStatus.DENIED),
    );

    await expect(requestPushToken({ prompt: false })).resolves.toEqual({
      status: "denied",
    });
    expect(mockedRequestPermissions).not.toHaveBeenCalled();
  });

  it("다시 물을 수 없으면 요청하지 않고 denied다", async () => {
    mockedGetPermissions.mockResolvedValue(
      permission(false, false, PermissionStatus.DENIED),
    );

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "denied",
    });
    expect(mockedRequestPermissions).not.toHaveBeenCalled();
  });

  it("토큰 발급이 실패하면 unavailable이다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(true));
    mockGetToken.mockRejectedValue(new Error("SERVICE_NOT_AVAILABLE"));

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("토큰이 빈 값이면 unavailable이다", async () => {
    mockedGetPermissions.mockResolvedValue(permission(true));
    mockGetToken.mockResolvedValue("");

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("권한 조회가 실패하면 unavailable이다", async () => {
    mockedGetPermissions.mockRejectedValue(new Error("native"));

    await expect(requestPushToken({ prompt: true })).resolves.toEqual({
      status: "unavailable",
    });
  });

  it("iOS는 채널을 만들지 않는다", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    mockedGetPermissions.mockResolvedValue(permission(true));

    await requestPushToken({ prompt: true });

    expect(mockedSetChannel).not.toHaveBeenCalled();
  });

  it("Android는 권한을 묻기 전에 기본 채널을 만든다", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    mockedGetPermissions.mockResolvedValue(permission(true));

    await requestPushToken({ prompt: true });

    expect(mockedSetChannel).toHaveBeenCalledWith(
      "default",
      expect.objectContaining({ name: "알림", importance: 5 }),
    );
    expect(mockedSetChannel.mock.invocationCallOrder[0]).toBeLessThan(
      mockedGetPermissions.mock.invocationCallOrder[0],
    );
  });
});
