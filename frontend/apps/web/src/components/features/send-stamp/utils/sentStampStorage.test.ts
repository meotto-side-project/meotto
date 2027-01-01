import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SENT_STAMP_STORAGE_KEYS } from "../constants/storage";
import {
  isSentStampConfirmed,
  markSentStampConfirmed,
  readSentStampViewKey,
  saveSentStampViewKey,
} from "./sentStampStorage";

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("viewKey", () => {
  it("저장한 값을 id별로 다시 읽는다", () => {
    saveSentStampViewKey(7, "key-7");
    saveSentStampViewKey(8, "key-8");

    expect(readSentStampViewKey(7)).toBe("key-7");
    expect(readSentStampViewKey(8)).toBe("key-8");
    expect(readSentStampViewKey(9)).toBeNull();
  });
});

describe("확인함 표시", () => {
  it("표시한 id만 확인한 편지이고 그 편지의 viewKey만 지운다", () => {
    saveSentStampViewKey(7, "key-7");
    saveSentStampViewKey(8, "key-8");

    markSentStampConfirmed(7);

    expect(isSentStampConfirmed(7)).toBe(true);
    expect(readSentStampViewKey(7)).toBeNull();
    expect(isSentStampConfirmed(8)).toBe(false);
    expect(readSentStampViewKey(8)).toBe("key-8");
  });

  it("표시를 저장하지 못해도 viewKey는 지운다", () => {
    saveSentStampViewKey(7, "key-7");
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    markSentStampConfirmed(7);

    expect(
      window.sessionStorage.getItem(SENT_STAMP_STORAGE_KEYS.viewKey(7)),
    ).toBeNull();
  });
});

it("sessionStorage 접근이 모두 예외를 던져도 예외 없이 값이 없는 것으로 본다", () => {
  const fail = () => {
    throw new Error("SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(fail);
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(fail);

  expect(() => {
    saveSentStampViewKey(1, "key-1");
    markSentStampConfirmed(1);
  }).not.toThrow();
  expect(readSentStampViewKey(1)).toBeNull();
  expect(isSentStampConfirmed(1)).toBe(false);
});
