import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { shareToKakao } from "../../../account/share/utils/kakaoSdk";
import { shareOrCopy } from "../../../account/share/utils/shareOrCopy";
import { type BadgeItem, toBadgeItems } from "../../constants/badges";
import { saveImage } from "../../utils/saveImage";
import BadgeShareSheet from "./BadgeShareSheet";

vi.mock("../../../account/share/utils/kakaoSdk", () => ({
  shareToKakao: vi.fn(),
  getKakaoJsKey: () => null,
}));
vi.mock("../../../account/share/utils/shareOrCopy", () => ({
  shareOrCopy: vi.fn(),
}));
vi.mock("../../utils/saveImage", () => ({ saveImage: vi.fn() }));

const hamburger = toBadgeItems([
  { badgeType: "HAMBURGER", acquired: true },
]).find((badge): badge is BadgeItem => badge.badgeType === "HAMBURGER");

const renderSheet = (onClose = vi.fn()) => {
  if (!hamburger) throw new Error("햄버거 배지가 없다");
  render(<BadgeShareSheet badge={hamburger} onClose={onClose} />);
  return onClose;
};

beforeEach(() => {
  vi.mocked(shareToKakao).mockResolvedValue("shared");
  vi.mocked(shareOrCopy).mockResolvedValue("shared");
  vi.mocked(saveImage).mockResolvedValue(true);
});

afterEach(() => {
  vi.clearAllMocks();
});

it("제목, 배지 이름, 공유 대상 4개, 공유하기, 닫기를 보여준다 (F-35)", () => {
  renderSheet();

  const dialog = screen.getByRole("dialog", { name: "내 배지 공유하기" });
  expect(within(dialog).getByText("햄버거")).toBeInTheDocument();
  const targets = within(
    within(dialog).getByRole("list", { name: "공유 대상" }),
  ).getAllByRole("listitem");
  expect(targets.map((item) => item.textContent)).toEqual([
    "카카오톡",
    "네이버",
    "저장하기",
    "더보기",
  ]);
  expect(
    within(dialog).getByRole("button", { name: "공유하기" }),
  ).toBeInTheDocument();
  expect(
    within(dialog).getByRole("button", { name: "닫기" }),
  ).toBeInTheDocument();
});

it("닫기를 누르면 onClose가 호출된다 (F-35)", async () => {
  const user = userEvent.setup();
  const onClose = renderSheet();

  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(onClose).toHaveBeenCalledOnce();
});

it("Escape와 배경 클릭으로도 닫힌다", async () => {
  const user = userEvent.setup();
  const onClose = renderSheet();

  await user.keyboard("{Escape}");
  await user.click(screen.getByTestId("bottom-sheet-backdrop"));

  expect(onClose).toHaveBeenCalledTimes(2);
});

it("카카오톡은 앱 링크와 획득 문구로 shareToKakao를 호출한다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(screen.getByRole("button", { name: "카카오톡" }));

  expect(shareToKakao).toHaveBeenCalledExactlyOnceWith(
    window.location.origin,
    "7번 출석해서 받은 햄버거 배지",
  );
});

it("네이버는 네이버 공유 주소를 새 창으로 연다", () => {
  renderSheet();

  const link = screen.getByRole("link", { name: "네이버" });
  expect(link).toHaveAttribute(
    "href",
    `https://share.naver.com/web/shareView?url=${encodeURIComponent(window.location.origin)}&title=${encodeURIComponent("7번 출석해서 받은 햄버거 배지")}`,
  );
  expect(link).toHaveAttribute("target", "_blank");
});

it("더보기와 공유하기는 shareOrCopy를 호출한다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(screen.getByRole("button", { name: "더보기" }));
  await user.click(screen.getByRole("button", { name: "공유하기" }));

  expect(shareOrCopy).toHaveBeenCalledTimes(2);
  expect(shareOrCopy).toHaveBeenCalledWith(
    window.location.origin,
    "7번 출석해서 받은 햄버거 배지",
  );
});

it("저장하기는 배지 이미지를 저장하고 성공하면 토스트가 없다", async () => {
  const user = userEvent.setup();
  renderSheet();

  await user.click(screen.getByRole("button", { name: "저장하기" }));

  expect(saveImage).toHaveBeenCalledExactlyOnceWith(
    "/images/badges/hamburger.svg",
    "햄버거.svg",
  );
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

it("저장에 실패하면 실패 토스트를 보여준다", async () => {
  const user = userEvent.setup();
  vi.mocked(saveImage).mockResolvedValue(false);
  renderSheet();

  await user.click(screen.getByRole("button", { name: "저장하기" }));

  expect(screen.getByRole("status")).toHaveTextContent(
    "배지 이미지를 저장하지 못했어요",
  );
});

it("공유 결과가 copied, copy-failed면 토스트를 보여준다", async () => {
  const user = userEvent.setup();
  vi.mocked(shareOrCopy).mockResolvedValueOnce("copied");
  renderSheet();

  await user.click(screen.getByRole("button", { name: "더보기" }));
  expect(screen.getByRole("status")).toHaveTextContent("링크를 복사했어요");
  expect(screen.getByText("링크를 복사했어요")).not.toHaveClass("bg-danger");

  vi.mocked(shareOrCopy).mockResolvedValueOnce("copy-failed");
  await user.click(screen.getByRole("button", { name: "공유하기" }));
  expect(screen.getByRole("status")).toHaveTextContent(
    "링크를 복사하지 못했어요",
  );
  expect(screen.getByText("링크를 복사하지 못했어요")).toHaveClass("bg-danger");
});

it("공유 결과가 shared, cancelled면 토스트가 없다", async () => {
  const user = userEvent.setup();
  vi.mocked(shareOrCopy).mockResolvedValueOnce("cancelled");
  renderSheet();

  await user.click(screen.getByRole("button", { name: "더보기" }));
  await act(async () => {});

  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});
