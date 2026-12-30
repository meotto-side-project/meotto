import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SENT_STAMP_STORAGE_KEY } from "../constants/storage";
import {
  clearSentStamp,
  parseSentStamp,
  readRawSentStamp,
  saveSentStamp,
} from "./sentStampStorage";

const read = (id: number) => {
  const raw = readRawSentStamp(id);
  return raw === null ? null : parseSentStamp(raw, id);
};

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("saveSentStamp", () => {
  it("저장한 값을 id로 다시 읽는다", () => {
    const saved = saveSentStamp({
      id: 7,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "이토마",
      keywords: ["다정해요", "귀여워요"],
      message: "고마워",
    });

    expect(saved).toBe(true);
    expect(read(7)).toEqual({
      id: 7,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "이토마",
      keywords: ["다정해요", "귀여워요"],
      message: "고마워",
    });
  });

  it("메시지가 없거나 공백만 있으면 null로 저장한다", () => {
    saveSentStamp({
      id: 1,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "이토마",
      keywords: ["다정해요"],
    });
    saveSentStamp({
      id: 2,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "이토마",
      keywords: ["다정해요"],
      message: "   ",
    });

    expect(read(1)?.message).toBeNull();
    expect(read(2)?.message).toBeNull();
  });

  it("sessionStorage에 쓸 수 없으면 예외 없이 false를 돌려준다", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });

    expect(
      saveSentStamp({
        id: 1,
        createdAt: "2026-09-20T10:00:00",
        receiverNickname: "이토마",
        keywords: ["다정해요"],
      }),
    ).toBe(false);
  });
});

describe("읽기", () => {
  it("저장된 값이 없으면 null이다", () => {
    expect(read(3)).toBeNull();
  });

  it("JSON이 아니거나 형식이 맞지 않으면 null이다", () => {
    window.sessionStorage.setItem(SENT_STAMP_STORAGE_KEY(4), "{oops");
    window.sessionStorage.setItem(
      SENT_STAMP_STORAGE_KEY(5),
      JSON.stringify({ id: 5, receiverNickname: "이토마" }),
    );
    window.sessionStorage.setItem(
      SENT_STAMP_STORAGE_KEY(6),
      JSON.stringify({
        id: 6,
        receiverNickname: "이토마",
        keywords: ["없는 키워드"],
        message: null,
        createdAt: "2026-09-20T10:00:00",
      }),
    );

    expect(read(4)).toBeNull();
    expect(read(5)).toBeNull();
    expect(read(6)).toBeNull();
  });

  it("키의 id와 값의 id가 다르면 null이다", () => {
    window.sessionStorage.setItem(
      SENT_STAMP_STORAGE_KEY(8),
      JSON.stringify({
        id: 9,
        receiverNickname: "이토마",
        keywords: [],
        message: "안녕",
        createdAt: "2026-09-20T10:00:00",
      }),
    );

    expect(read(8)).toBeNull();
  });

  it("sessionStorage 접근이 예외를 던지면 null이다", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(readRawSentStamp(1)).toBeNull();
  });
});

describe("clearSentStamp", () => {
  it("저장값을 지운다", () => {
    saveSentStamp({
      id: 1,
      createdAt: "2026-09-20T10:00:00",
      receiverNickname: "이토마",
      keywords: ["다정해요"],
    });

    clearSentStamp(1);

    expect(read(1)).toBeNull();
  });

  it("sessionStorage 접근이 예외를 던져도 예외를 던지지 않는다", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(() => clearSentStamp(1)).not.toThrow();
  });
});
