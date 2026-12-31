import { type Badge } from "../schemas/board";

export interface BadgeMeta {
  name: string;
  image: string;
  acquiredReason: string;
  lockedReason: string;
}

// 배열 순서가 화면 노출 순서다(Figma 11/16 배지 컬렉션).
// 획득 조건(지표·N)은 BE `BadgeType` enum과 같아야 한다.
export const BADGE_CATALOG = [
  {
    type: "KETCHUP",
    name: "케찹",
    image: "/images/badges/ketchup.svg",
    acquiredReason: "친구를 1명 추가해서 받은 케찹 배지",
    lockedReason: "친구를 1명 추가하면 받을 수 있어요",
  },
  {
    type: "PASTA",
    name: "파스타",
    image: "/images/badges/pasta.svg",
    acquiredReason: "토마토를 10개 전달해서 받은 파스타 배지",
    lockedReason: "토마토를 10개 전달하면 받을 수 있어요",
  },
  {
    type: "JUICE",
    name: "토마토주스",
    image: "/images/badges/juice.svg",
    acquiredReason: "친구를 5명 추가해서 받은 토마토주스 배지",
    lockedReason: "친구를 5명 추가하면 받을 수 있어요",
  },
  {
    type: "PIZZA",
    name: "피자",
    image: "/images/badges/pizza.svg",
    acquiredReason: "토마토를 20번 주고받아서 받은 피자 배지",
    lockedReason: "토마토를 20번 주고받으면 받을 수 있어요",
  },
  {
    type: "SALAD",
    name: "샐러드",
    image: "/images/badges/salad.svg",
    acquiredReason: "토마토를 10개 받아서 받은 샐러드 배지",
    lockedReason: "토마토를 10개 받으면 받을 수 있어요",
  },
  {
    type: "HAMBURGER",
    name: "햄버거",
    image: "/images/badges/hamburger.svg",
    acquiredReason: "7번 출석해서 받은 햄버거 배지",
    lockedReason: "7번 출석하면 받을 수 있어요",
  },
] as const;

export type BadgeType = (typeof BADGE_CATALOG)[number]["type"];

export interface BadgeItem extends BadgeMeta {
  badgeType: BadgeType;
  acquired: boolean;
}

// 응답에 없는 종류는 잠금으로, 카탈로그에 없는 종류(BE가 먼저 추가한 것)는 무시한다.
export const toBadgeItems = (badges: readonly Badge[]): BadgeItem[] =>
  BADGE_CATALOG.map(({ type, ...meta }) => ({
    badgeType: type,
    ...meta,
    acquired: badges.some(
      (badge) => badge.badgeType === type && badge.acquired,
    ),
  }));
