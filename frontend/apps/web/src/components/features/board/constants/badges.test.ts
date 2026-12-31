import { describe, expect, it } from "vitest";

import { BADGE_CATALOG, toBadgeItems } from "./badges";

describe("BADGE_CATALOG", () => {
  it("BE enum 6종을 시안 순서로 가진다", () => {
    expect(BADGE_CATALOG.map(({ type }) => type)).toEqual([
      "KETCHUP",
      "PASTA",
      "JUICE",
      "PIZZA",
      "SALAD",
      "HAMBURGER",
    ]);
  });

  it("한글 이름이 시안과 같다", () => {
    expect(BADGE_CATALOG.map(({ name }) => name)).toEqual([
      "케찹",
      "파스타",
      "토마토주스",
      "피자",
      "샐러드",
      "햄버거",
    ]);
  });
});

describe("toBadgeItems", () => {
  it("응답 순서와 상관없이 카탈로그 순서로 acquired를 채운다", () => {
    const items = toBadgeItems([
      { badgeType: "HAMBURGER", acquired: true },
      { badgeType: "KETCHUP", acquired: true },
      { badgeType: "PASTA", acquired: false },
    ]);

    expect(
      items.map(({ badgeType, acquired }) => [badgeType, acquired]),
    ).toEqual([
      ["KETCHUP", true],
      ["PASTA", false],
      ["JUICE", false],
      ["PIZZA", false],
      ["SALAD", false],
      ["HAMBURGER", true],
    ]);
  });

  it("응답에 없는 배지는 잠금이다", () => {
    const items = toBadgeItems([]);

    expect(items).toHaveLength(6);
    expect(items.every(({ acquired }) => !acquired)).toBe(true);
  });

  it("카탈로그에 없는 badgeType은 무시한다", () => {
    const items = toBadgeItems([
      { badgeType: "UNKNOWN_FUTURE", acquired: true },
      { badgeType: "PIZZA", acquired: true },
    ]);

    expect(items).toHaveLength(6);
    expect(items.filter(({ acquired }) => acquired)).toEqual([
      expect.objectContaining({ badgeType: "PIZZA", name: "피자" }),
    ]);
  });
});

describe("획득 사유 문구", () => {
  it("배지마다 획득 사유와 잠금 조건 문구를 가진다", () => {
    expect(
      BADGE_CATALOG.map(({ type, acquiredReason, lockedReason }) => [
        type,
        acquiredReason,
        lockedReason,
      ]),
    ).toEqual([
      [
        "KETCHUP",
        "친구를 1명 추가해서 받은 케찹 배지",
        "친구를 1명 추가하면 받을 수 있어요",
      ],
      [
        "PASTA",
        "토마토를 10개 전달해서 받은 파스타 배지",
        "토마토를 10개 전달하면 받을 수 있어요",
      ],
      [
        "JUICE",
        "친구를 5명 추가해서 받은 토마토주스 배지",
        "친구를 5명 추가하면 받을 수 있어요",
      ],
      [
        "PIZZA",
        "토마토를 20번 주고받아서 받은 피자 배지",
        "토마토를 20번 주고받으면 받을 수 있어요",
      ],
      [
        "SALAD",
        "토마토를 10개 받아서 받은 샐러드 배지",
        "토마토를 10개 받으면 받을 수 있어요",
      ],
      [
        "HAMBURGER",
        "7번 출석해서 받은 햄버거 배지",
        "7번 출석하면 받을 수 있어요",
      ],
    ]);
  });
});
