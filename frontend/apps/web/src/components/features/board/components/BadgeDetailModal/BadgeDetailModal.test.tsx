import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { type BadgeItem, toBadgeItems } from "../../constants/badges";
import BadgeDetailModal from "./BadgeDetailModal";

const badges: BadgeItem[] = toBadgeItems([
  { badgeType: "KETCHUP", acquired: true },
  { badgeType: "PASTA", acquired: false },
  { badgeType: "HAMBURGER", acquired: true },
]);

const renderModal = (
  initialBadgeType: BadgeItem["badgeType"] = "KETCHUP",
  handlers: { onClose?: () => void; onShare?: (type: string) => void } = {},
) =>
  render(
    <BadgeDetailModal
      badges={badges}
      initialBadgeType={initialBadgeType}
      onClose={handlers.onClose ?? vi.fn()}
      onShare={handlers.onShare ?? vi.fn()}
    />,
  );

it("제목으로 이름 붙은 모달 dialog를 보여준다", () => {
  renderModal("HAMBURGER");

  const dialog = screen.getByRole("dialog", { name: "햄버거 배지" });
  expect(dialog).toHaveAttribute("aria-modal", "true");
});

it("획득한 배지는 획득 사유 문구와 활성 공유 버튼을 보여준다", () => {
  renderModal("KETCHUP");

  expect(
    screen.getByText("친구를 1명 추가해서 받은 케찹 배지"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "내 배지 공유하기" }),
  ).toBeEnabled();
});

it("잠금 배지는 잠금 문구를 보여주고 공유 버튼이 비활성이다", () => {
  renderModal("PASTA");

  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();
  expect(
    screen.getByText("토마토를 10개 전달하면 받을 수 있어요"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "내 배지 공유하기" }),
  ).toBeDisabled();
});

it("배지 개수만큼 도트가 있고 현재 배지가 표시된다", () => {
  renderModal("JUICE");

  const dots = screen.getAllByRole("button", { name: /배지 보기$/ });
  expect(dots).toHaveLength(6);
  expect(
    screen.getByRole("button", { name: "토마토주스 배지 보기" }),
  ).toHaveAttribute("aria-current", "true");
});

it("도트를 누르면 해당 배지로 이동한다", async () => {
  const user = userEvent.setup();
  renderModal("KETCHUP");

  await user.click(screen.getByRole("button", { name: "햄버거 배지 보기" }));

  expect(
    screen.getByRole("dialog", { name: "햄버거 배지" }),
  ).toBeInTheDocument();
  expect(screen.getByText("7번 출석해서 받은 햄버거 배지")).toBeInTheDocument();
});

it("좌우 방향키로 이전·다음 배지로 이동하고 양 끝에서 멈춘다", async () => {
  const user = userEvent.setup();
  renderModal("KETCHUP");

  await user.keyboard("{ArrowLeft}");
  expect(screen.getByRole("dialog", { name: "케찹 배지" })).toBeInTheDocument();

  await user.keyboard("{ArrowRight}");
  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();

  await user.keyboard("{ArrowLeft}");
  expect(screen.getByRole("dialog", { name: "케찹 배지" })).toBeInTheDocument();
});

it("마지막 배지에서 오른쪽 방향키를 눌러도 넘어가지 않는다", async () => {
  const user = userEvent.setup();
  renderModal("HAMBURGER");

  await user.keyboard("{ArrowRight}");

  expect(
    screen.getByRole("dialog", { name: "햄버거 배지" }),
  ).toBeInTheDocument();
});

it("왼쪽으로 스와이프하면 다음 배지, 오른쪽이면 이전 배지로 이동한다", () => {
  renderModal("PASTA");
  const dialog = screen.getByRole("dialog");

  fireEvent.touchStart(dialog, { touches: [{ clientX: 200 }] });
  fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 100 }] });
  expect(
    screen.getByRole("dialog", { name: "토마토주스 배지" }),
  ).toBeInTheDocument();

  fireEvent.touchStart(dialog, { touches: [{ clientX: 100 }] });
  fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 200 }] });
  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();
});

it("짧은 터치 이동은 배지를 바꾸지 않는다", () => {
  renderModal("PASTA");
  const dialog = screen.getByRole("dialog");

  fireEvent.touchStart(dialog, { touches: [{ clientX: 100 }] });
  fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 110 }] });

  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();
});

it("X 버튼을 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderModal("KETCHUP", { onClose });

  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(onClose).toHaveBeenCalledOnce();
});

it("Esc를 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderModal("KETCHUP", { onClose });

  await user.keyboard("{Escape}");

  expect(onClose).toHaveBeenCalledOnce();
});

it("열리면 dialog로 포커스가 이동한다", () => {
  renderModal("KETCHUP");

  expect(screen.getByRole("dialog")).toHaveFocus();
});

it("공유 버튼을 누르면 현재 배지 타입으로 onShare가 호출된다", async () => {
  const user = userEvent.setup();
  const onShare = vi.fn();
  renderModal("KETCHUP", { onShare });

  await user.click(screen.getByRole("button", { name: "햄버거 배지 보기" }));
  await user.click(screen.getByRole("button", { name: "내 배지 공유하기" }));

  expect(onShare).toHaveBeenCalledExactlyOnceWith("HAMBURGER");
});

it("잠금 배지에서는 공유 버튼을 눌러도 onShare가 호출되지 않는다", async () => {
  const user = userEvent.setup();
  const onShare = vi.fn();
  renderModal("PASTA", { onShare });

  await user.click(screen.getByRole("button", { name: "내 배지 공유하기" }));

  expect(onShare).not.toHaveBeenCalled();
});

it("onShare가 없으면 획득한 배지도 공유 버튼이 비활성이다", () => {
  render(
    <BadgeDetailModal
      badges={badges}
      initialBadgeType="KETCHUP"
      onClose={vi.fn()}
    />,
  );

  expect(
    screen.getByRole("button", { name: "내 배지 공유하기" }),
  ).toBeDisabled();
});

it("배지 슬라이드가 한 줄로 이어지고 현재 배지 위치로 이동한다", () => {
  renderModal("PASTA");

  expect(screen.getByTestId("badge-detail-track").style.transform).toBe(
    "translateX(calc(-100% + 0px))",
  );
});

it("현재 배지가 아닌 슬라이드는 보조 기술에서 숨긴다", () => {
  renderModal("PASTA");

  const current = screen
    .getByText("토마토를 10개 전달하면 받을 수 있어요")
    .closest("[aria-hidden]");
  const other = screen
    .getByText("친구를 1명 추가해서 받은 케찹 배지")
    .closest("[aria-hidden]");

  expect(current).toBeNull();
  expect(other).toHaveAttribute("aria-hidden", "true");
});

it("스와이프하는 동안 손가락을 따라 이동하고 끝나면 제자리로 정리된다", () => {
  renderModal("PASTA");
  const dialog = screen.getByRole("dialog");
  const track = screen.getByTestId("badge-detail-track");

  fireEvent.touchStart(dialog, { touches: [{ clientX: 200 }] });
  fireEvent.touchMove(dialog, { touches: [{ clientX: 150 }] });
  expect(track.style.transform).toBe("translateX(calc(-100% - 50px))");

  fireEvent.touchEnd(dialog, { changedTouches: [{ clientX: 150 }] });
  expect(track.style.transform).toBe("translateX(calc(-200% + 0px))");
});

it("첫 배지에서 오른쪽, 마지막 배지에서 왼쪽으로 끌어도 밀리지 않는다", () => {
  renderModal("KETCHUP");
  const dialog = screen.getByRole("dialog");
  const track = screen.getByTestId("badge-detail-track");

  fireEvent.touchStart(dialog, { touches: [{ clientX: 100 }] });
  fireEvent.touchMove(dialog, { touches: [{ clientX: 180 }] });

  expect(track.style.transform).toBe("translateX(calc(0% + 0px))");
});

it("두 번째 손가락이 닿았다 떼어져도 첫 손가락의 스와이프로 오인하지 않는다", () => {
  renderModal("PASTA");
  const dialog = screen.getByRole("dialog");

  fireEvent.touchStart(dialog, {
    touches: [{ identifier: 1, clientX: 100 }],
  });
  fireEvent.touchStart(dialog, {
    touches: [
      { identifier: 1, clientX: 100 },
      { identifier: 2, clientX: 200 },
    ],
  });
  fireEvent.touchEnd(dialog, {
    changedTouches: [{ identifier: 2, clientX: 200 }],
  });

  expect(
    screen.getByRole("dialog", { name: "파스타 배지" }),
  ).toBeInTheDocument();
});

it("닫기 버튼이 다이얼로그 안에 있어 포커스 이동 범위에 포함된다", () => {
  renderModal("KETCHUP");

  const dialog = screen.getByRole("dialog");

  expect(dialog).toContainElement(screen.getByRole("button", { name: "닫기" }));
});
