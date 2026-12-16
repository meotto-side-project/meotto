import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import BottomSheet from "@/components/ui/BottomSheet/BottomSheet";

it("열리면 제목으로 이름 붙은 모달 dialog와 내용을 렌더링한다", () => {
  render(
    <BottomSheet open onClose={() => {}} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );

  const dialog = screen.getByRole("dialog", { name: "친구" });
  expect(dialog).toHaveAttribute("aria-modal", "true");
  expect(dialog).toContainElement(screen.getByText("내용"));
});

it("open이 false면 렌더링하지 않는다", () => {
  render(
    <BottomSheet open={false} onClose={() => {}} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );

  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("action이 없으면 닫기 버튼이 있고 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <BottomSheet open onClose={onClose} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );
  await user.click(screen.getByRole("button", { name: "닫기" }));

  expect(onClose).toHaveBeenCalledOnce();
});

it("action이 있으면 닫기 버튼 대신 action을 보여준다", () => {
  render(
    <BottomSheet
      open
      onClose={() => {}}
      title="친구"
      action={<button type="button">메시지 작성</button>}
    >
      <p>내용</p>
    </BottomSheet>,
  );

  expect(
    screen.getByRole("button", { name: "메시지 작성" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "닫기" }),
  ).not.toBeInTheDocument();
});

it("배경을 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <BottomSheet open onClose={onClose} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );
  await user.click(screen.getByTestId("bottom-sheet-backdrop"));

  expect(onClose).toHaveBeenCalledOnce();
});

it("시트 안을 누르면 onClose가 호출되지 않는다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <BottomSheet open onClose={onClose} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );
  await user.click(screen.getByText("내용"));

  expect(onClose).not.toHaveBeenCalled();
});

it("ESC를 누르면 onClose가 호출된다", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();

  render(
    <BottomSheet open onClose={onClose} title="친구">
      <p>내용</p>
    </BottomSheet>,
  );
  await user.keyboard("{Escape}");

  expect(onClose).toHaveBeenCalledOnce();
});

it("header는 스크롤되는 내용 영역 밖에 고정해서 렌더링한다", () => {
  render(
    <BottomSheet
      open
      onClose={() => {}}
      title="친구"
      header={<input aria-label="검색" />}
    >
      <p>내용</p>
    </BottomSheet>,
  );

  const scrollArea = screen.getByText("내용").parentElement;
  expect(screen.getByLabelText("검색")).toBeInTheDocument();
  expect(scrollArea).not.toContainElement(screen.getByLabelText("검색"));
});
