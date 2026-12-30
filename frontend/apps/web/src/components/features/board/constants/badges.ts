import { type Badge } from "../schemas/board";

export interface BadgeMeta {
  name: string;
  image: string;
}

// 배열 순서가 화면 노출 순서다(Figma 11/16 배지 컬렉션).
export const BADGE_CATALOG = [
  { type: "KETCHUP", name: "케찹", image: "/images/badges/ketchup.svg" },
  { type: "PASTA", name: "파스타", image: "/images/badges/pasta.svg" },
  { type: "JUICE", name: "토마토주스", image: "/images/badges/juice.svg" },
  { type: "PIZZA", name: "피자", image: "/images/badges/pizza.svg" },
  { type: "SALAD", name: "샐러드", image: "/images/badges/salad.svg" },
  { type: "HAMBURGER", name: "햄버거", image: "/images/badges/hamburger.svg" },
] as const;

export type BadgeType = (typeof BADGE_CATALOG)[number]["type"];

export interface BadgeItem extends BadgeMeta {
  badgeType: BadgeType;
  acquired: boolean;
}

// 응답에 없는 종류는 잠금으로, 카탈로그에 없는 종류(BE가 먼저 추가한 것)는 무시한다.
export const toBadgeItems = (badges: readonly Badge[]): BadgeItem[] =>
  BADGE_CATALOG.map(({ type, name, image }) => ({
    badgeType: type,
    name,
    image,
    acquired: badges.some(
      (badge) => badge.badgeType === type && badge.acquired,
    ),
  }));
