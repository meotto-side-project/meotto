import { PermissionStatus } from "expo";
import {
  IosAuthorizationStatus,
  type NotificationPermissionsStatus,
} from "expo-notifications";

import {
  isPushPermissionAllowed,
  shouldRequestPushPermission,
  toNotAllowedResult,
  toPushTokenResult,
} from "@/components/features/webview/utils/pushTokenResult";

function androidPermission(
  granted: boolean,
  canAskAgain = true,
): NotificationPermissionsStatus {
  return {
    status: granted ? PermissionStatus.GRANTED : PermissionStatus.UNDETERMINED,
    granted,
    canAskAgain,
    expires: "never",
  };
}

function iosPermission(
  status: IosAuthorizationStatus,
  canAskAgain = true,
): NotificationPermissionsStatus {
  return {
    ...androidPermission(
      status === IosAuthorizationStatus.AUTHORIZED,
      canAskAgain,
    ),
    ios: {
      status,
      allowsDisplayInNotificationCenter: null,
      allowsDisplayOnLockScreen: null,
      allowsDisplayInCarPlay: null,
      allowsAlert: null,
      allowsBadge: null,
      allowsSound: null,
      allowsCriticalAlerts: null,
      alertStyle: 0,
      allowsPreviews: null,
      providesAppNotificationSettings: null,
      allowsAnnouncements: null,
    },
  };
}

describe("isPushPermissionAllowed", () => {
  it("Android는 granted로 판단한다", () => {
    expect(isPushPermissionAllowed(androidPermission(true))).toBe(true);
    expect(isPushPermissionAllowed(androidPermission(false))).toBe(false);
  });

  it.each([
    IosAuthorizationStatus.AUTHORIZED,
    IosAuthorizationStatus.PROVISIONAL,
    IosAuthorizationStatus.EPHEMERAL,
  ])("iOS 상태 %s는 허용이다", (status) => {
    expect(isPushPermissionAllowed(iosPermission(status))).toBe(true);
  });

  it.each([
    IosAuthorizationStatus.NOT_DETERMINED,
    IosAuthorizationStatus.DENIED,
  ])("iOS 상태 %s는 허용이 아니다", (status) => {
    expect(isPushPermissionAllowed(iosPermission(status))).toBe(false);
  });
});

describe("shouldRequestPushPermission", () => {
  it("허용 전이고 다시 물을 수 있으면 prompt일 때만 요청한다", () => {
    expect(shouldRequestPushPermission(androidPermission(false), true)).toBe(
      true,
    );
    expect(shouldRequestPushPermission(androidPermission(false), false)).toBe(
      false,
    );
  });

  it("이미 허용했으면 요청하지 않는다", () => {
    expect(shouldRequestPushPermission(androidPermission(true), true)).toBe(
      false,
    );
  });

  it("다시 물을 수 없으면 요청하지 않는다", () => {
    expect(
      shouldRequestPushPermission(androidPermission(false, false), true),
    ).toBe(false);
  });
});

describe("toNotAllowedResult", () => {
  const androidDenied: NotificationPermissionsStatus = {
    ...androidPermission(false),
    status: PermissionStatus.DENIED,
  };

  it("묻지 않았고 Android가 미결정이면 unavailable이다", () => {
    expect(toNotAllowedResult(androidPermission(false), false)).toEqual({
      status: "unavailable",
    });
  });

  it("묻지 않았고 iOS가 NOT_DETERMINED면 unavailable이다", () => {
    expect(
      toNotAllowedResult(
        iosPermission(IosAuthorizationStatus.NOT_DETERMINED),
        false,
      ),
    ).toEqual({ status: "unavailable" });
  });

  it("물어봤으면 미결정으로 남아도 denied다", () => {
    expect(toNotAllowedResult(androidPermission(false), true)).toEqual({
      status: "denied",
    });
  });

  it("이미 거절한 상태는 묻지 않았어도 denied다", () => {
    expect(toNotAllowedResult(androidDenied, false)).toEqual({
      status: "denied",
    });
    expect(
      toNotAllowedResult(iosPermission(IosAuthorizationStatus.DENIED), false),
    ).toEqual({ status: "denied" });
  });

  it("다시 물을 수 없으면 미결정이어도 denied다", () => {
    expect(toNotAllowedResult(androidPermission(false, false), false)).toEqual({
      status: "denied",
    });
    expect(
      toNotAllowedResult(
        iosPermission(IosAuthorizationStatus.NOT_DETERMINED, false),
        false,
      ),
    ).toEqual({ status: "denied" });
  });
});

describe("toPushTokenResult", () => {
  it("토큰이 있으면 granted다", () => {
    expect(toPushTokenResult("fcm-token")).toEqual({
      status: "granted",
      token: "fcm-token",
    });
  });

  it.each(["", null, undefined])("토큰이 %p면 unavailable이다", (token) => {
    expect(toPushTokenResult(token)).toEqual({ status: "unavailable" });
  });
});
