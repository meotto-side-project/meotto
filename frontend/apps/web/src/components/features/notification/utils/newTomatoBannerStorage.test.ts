import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NEW_TOMATO_BANNER_STORAGE_KEY } from "../constants/storage";
import {
  readDismissedLetterId,
  saveDismissedLetterId,
} from "./newTomatoBannerStorage";

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("newTomatoBannerStorage", () => {
  it("저장한 id를 다시 읽는다", () => {
    saveDismissedLetterId(1, 12);

    expect(readDismissedLetterId(1)).toBe(12);
  });

  it("저장된 값이 없으면 null이다", () => {
    expect(readDismissedLetterId(1)).toBeNull();
  });

  it("회원별로 따로 저장한다", () => {
    saveDismissedLetterId(1, 12);
    saveDismissedLetterId(2, 5);

    expect(readDismissedLetterId(1)).toBe(12);
    expect(readDismissedLetterId(2)).toBe(5);
    expect(readDismissedLetterId(3)).toBeNull();
  });

  it.each([
    "",
    " ",
    "abc",
    "NaN",
    "Infinity",
    "1.5",
    "3px",
    "99999999999999999",
  ])("저장된 값이 정수가 아니면(%j) null이다", (raw) => {
    window.localStorage.setItem(NEW_TOMATO_BANNER_STORAGE_KEY(1), raw);

    expect(readDismissedLetterId(1)).toBeNull();
  });

  it("읽을 때 localStorage 접근이 예외를 던지면 null이다", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(readDismissedLetterId(1)).toBeNull();
  });

  it("쓸 때 localStorage 접근이 예외를 던져도 예외를 던지지 않는다", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(() => saveDismissedLetterId(1, 12)).not.toThrow();
  });
});
