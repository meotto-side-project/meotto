import {
  DEFAULT_ACTION_IDENTIFIER,
  type NotificationResponse,
} from "expo-notifications";

import { resolveNotificationResponsePath } from "@/components/features/webview/utils/notificationResponse";

function buildResponse({
  actionIdentifier = DEFAULT_ACTION_IDENTIFIER,
  data,
  remoteData,
}: {
  actionIdentifier?: string;
  data?: Record<string, unknown>;
  remoteData?: Record<string, string>;
}): NotificationResponse {
  return {
    actionIdentifier,
    notification: {
      date: 0,
      request: {
        identifier: "id",
        content: {
          title: null,
          subtitle: null,
          body: null,
          data: data ?? {},
          categoryIdentifier: null,
          sound: null,
          image: null,
          threadIdentifier: null,
        },
        trigger: remoteData
          ? {
              type: "push",
              remoteMessage: {
                collapseKey: null,
                data: remoteData,
                from: null,
                messageId: null,
                messageType: null,
                originalPriority: 0,
                priority: 0,
                sentTime: 0,
                to: null,
                ttl: 0,
                notification: null,
              },
            }
          : { type: "push" },
      },
    },
  };
}

describe("resolveNotificationResponsePath", () => {
  it("알림 본문을 누르면 content.data로 경로를 만든다", () => {
    expect(
      resolveNotificationResponsePath(
        buildResponse({ data: { type: "stamp", stampId: "5" } }),
      ),
    ).toBe("/new-letters?stampId=5");
  });

  it("content.data가 비어 있으면 Android remoteMessage.data를 쓴다", () => {
    expect(
      resolveNotificationResponsePath(
        buildResponse({ remoteData: { type: "home" } }),
      ),
    ).toBe("/");
  });

  it("본문 탭이 아닌 액션은 무시한다", () => {
    expect(
      resolveNotificationResponsePath(
        buildResponse({
          actionIdentifier: "reply",
          data: { type: "home" },
        }),
      ),
    ).toBeNull();
  });

  it("응답이 없으면 null이다", () => {
    expect(resolveNotificationResponsePath(null)).toBeNull();
  });
});
