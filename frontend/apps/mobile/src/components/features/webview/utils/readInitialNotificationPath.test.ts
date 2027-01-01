import {
  clearLastNotificationResponseAsync,
  DEFAULT_ACTION_IDENTIFIER,
  getLastNotificationResponseAsync,
  type NotificationResponse,
} from "expo-notifications";

import { readInitialNotificationPath } from "@/components/features/webview/utils/readInitialNotificationPath";

const mockGetInitialNotification = jest.fn<
  Promise<{ data?: Record<string, string> } | null>,
  [unknown]
>();

jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { extra: { firebaseEnabled: true } } },
}));

jest.mock("expo-notifications", () => ({
  ...jest.requireActual("expo-notifications"),
  getLastNotificationResponseAsync: jest.fn(),
  clearLastNotificationResponseAsync: jest.fn(),
}));

jest.mock("@/lib/firebase/loadMessaging", () => ({
  loadMessaging: () =>
    Promise.resolve({
      getMessaging: () => "messaging",
      getInitialNotification: (messaging: unknown) =>
        mockGetInitialNotification(messaging),
    }),
}));

const mockedGetLastResponse = jest.mocked(getLastNotificationResponseAsync);
const mockedClearLastResponse = jest.mocked(clearLastNotificationResponseAsync);

const TIMEOUT_MS = 1500;
const SLOW_MS = 5000;

function expoResponse(data: Record<string, unknown>): NotificationResponse {
  return {
    actionIdentifier: DEFAULT_ACTION_IDENTIFIER,
    notification: {
      date: 0,
      request: {
        identifier: "id",
        content: {
          title: null,
          subtitle: null,
          body: null,
          data,
          categoryIdentifier: null,
          sound: null,
          image: null,
          threadIdentifier: null,
        },
        trigger: { type: "push" },
      },
    },
  };
}

function after<T>(ms: number, value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}

// 가짜 시간을 ms만큼 흘린 뒤 결과가 나왔는지와 그 값을 본다. undefined는 아직 기다리는 중이다.
function startRead() {
  let result: string | null | undefined;
  void readInitialNotificationPath().then((path) => {
    result = path;
  });
  return async (ms: number) => {
    await jest.advanceTimersByTimeAsync(ms);
    return result;
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockedClearLastResponse.mockResolvedValue();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("readInitialNotificationPath", () => {
  it("둘 다 빨리 끝나면 expo 경로를 먼저 쓴다", async () => {
    mockedGetLastResponse.mockResolvedValue(
      expoResponse({ type: "stamp", stampId: "1" }),
    );
    mockGetInitialNotification.mockResolvedValue({ data: { type: "home" } });

    const result = await startRead()(0);

    expect(result).toBe("/new-letters?stampId=1");
    expect(mockedClearLastResponse).toHaveBeenCalledTimes(1);
  });

  it("expo에 알림이 없으면 firebase 경로를 쓴다", async () => {
    mockedGetLastResponse.mockResolvedValue(null);
    mockGetInitialNotification.mockResolvedValue({
      data: { type: "stamp", stampId: "2" },
    });

    const result = await startRead()(0);

    expect(result).toBe("/new-letters?stampId=2");
  });

  it("expo만 빠르고 firebase가 늦으면 기다리지 않고 expo 경로를 쓴다", async () => {
    mockedGetLastResponse.mockResolvedValue(expoResponse({ type: "home" }));
    mockGetInitialNotification.mockReturnValue(after(SLOW_MS, null));

    const result = await startRead()(0);

    expect(result).toBe("/");
  });

  it("firebase만 빠르고 expo가 늦으면 기한에 firebase 경로를 쓴다", async () => {
    mockedGetLastResponse.mockReturnValue(after(SLOW_MS, null));
    mockGetInitialNotification.mockResolvedValue({
      data: { type: "stamp", stampId: "3" },
    });

    const advance = startRead();

    await expect(advance(TIMEOUT_MS - 1)).resolves.toBeUndefined();
    await expect(advance(1)).resolves.toBe("/new-letters?stampId=3");
  });

  it("둘 다 기한을 넘기면 null로 시작한다", async () => {
    mockedGetLastResponse.mockReturnValue(
      after(SLOW_MS, expoResponse({ type: "home" })),
    );
    mockGetInitialNotification.mockReturnValue(
      after(SLOW_MS, { data: { type: "home" } }),
    );

    const advance = startRead();

    await expect(advance(TIMEOUT_MS - 1)).resolves.toBeUndefined();
    await expect(advance(1)).resolves.toBeNull();
  });

  it("둘 다 예외면 null이다", async () => {
    mockedGetLastResponse.mockRejectedValue(new Error("native"));
    mockGetInitialNotification.mockRejectedValue(new Error("native"));

    const result = await startRead()(0);

    expect(result).toBeNull();
  });

  it("한쪽이 예외여도 다른 쪽 경로를 쓴다", async () => {
    mockedGetLastResponse.mockRejectedValue(new Error("native"));
    mockGetInitialNotification.mockResolvedValue({ data: { type: "home" } });

    const result = await startRead()(0);

    expect(result).toBe("/");
  });
});
