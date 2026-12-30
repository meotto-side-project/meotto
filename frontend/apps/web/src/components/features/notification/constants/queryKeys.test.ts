import { describe, expect, it } from "vitest";

import { notificationQueryKeys } from "./queryKeys";

describe("notificationQueryKeys", () => {
  const keys = [
    notificationQueryKeys.registerFcmToken(),
    notificationQueryKeys.unregisterFcmToken(),
  ];

  it("모든 키가 notification으로 시작한다", () => {
    for (const key of keys) {
      expect(key[0]).toBe("notification");
    }
  });

  it("키가 서로 구분된다", () => {
    const serialized = keys.map((key) => JSON.stringify(key));

    expect(new Set(serialized).size).toBe(keys.length);
  });
});
