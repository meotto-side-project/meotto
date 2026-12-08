import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Avatar from "@/components/ui/Avatar/Avatar";
import {
  TOMATO_BODY_PATH,
  TOMATO_LEAF_PATH,
} from "@/components/ui/TomatoSymbol/TomatoSymbol";

test("src가 없으면 기본 아바타를 alt 이름의 이미지로 보여준다", () => {
  render(<Avatar alt="프로필 사진" />);

  expect(screen.getByRole("img", { name: "프로필 사진" }).tagName).toBe("svg");
});

test("기본 아바타는 Figma 좌표의 머리와 몸통 path 두 개로 그려진다", () => {
  render(<Avatar alt="프로필 사진" />);

  const paths = screen
    .getByRole("img", { name: "프로필 사진" })
    .querySelectorAll("path");

  expect(paths).toHaveLength(2);
  expect(paths[0].getAttribute("d")).toMatch(/^M53\.8541 72\.2333L/);
  expect(paths[1].getAttribute("d")).toMatch(/^M149\.032 156\.782L/);
  expect(paths[1].getAttribute("d")).toContain("L74.9957 93.6677L");
});

test("fallback을 person으로 주면 기본값과 같은 사람 실루엣을 그린다", () => {
  render(<Avatar alt="프로필 사진" fallback="person" />);

  const paths = screen
    .getByRole("img", { name: "프로필 사진" })
    .querySelectorAll("path");

  expect(paths).toHaveLength(2);
  expect(paths[0].getAttribute("d")).toMatch(/^M53\.8541 72\.2333L/);
});

test("fallback이 tomato면 토마토 몸통과 잎 실루엣을 alt 이름의 이미지로 그린다", () => {
  render(<Avatar alt="내 프로필 사진" fallback="tomato" />);

  const image = screen.getByRole("img", { name: "내 프로필 사진" });
  const paths = image.querySelectorAll("path");

  expect(image.tagName).toBe("svg");
  expect(paths).toHaveLength(2);
  expect(paths[0]).toHaveAttribute("d", TOMATO_BODY_PATH);
  expect(paths[1]).toHaveAttribute("d", TOMATO_LEAF_PATH);
});

test("src가 있으면 해당 사진을 보여준다", () => {
  render(<Avatar alt="프로필 사진" src="https://img.test/a.jpg" />);

  expect(screen.getByRole("img", { name: "프로필 사진" })).toHaveAttribute(
    "src",
    "https://img.test/a.jpg",
  );
});

test("fallback이 tomato여도 src가 있으면 사진을 보여준다", () => {
  render(
    <Avatar alt="프로필 사진" fallback="tomato" src="https://img.test/a.jpg" />,
  );

  expect(screen.getByRole("img", { name: "프로필 사진" })).toHaveAttribute(
    "src",
    "https://img.test/a.jpg",
  );
});
