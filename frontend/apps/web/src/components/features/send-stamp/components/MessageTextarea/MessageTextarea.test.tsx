import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import MessageTextarea from "./MessageTextarea";

it("호출자가 넘긴 aria-describedby로 카운터 연결이 덮어쓰이지 않는다", () => {
  render(
    <MessageTextarea
      label="메시지"
      value="가나"
      maxLength={200}
      onValueChange={() => {}}
      aria-describedby="other"
    />,
  );

  const textarea = screen.getByRole("textbox", { name: "메시지" });
  const counter = screen.getByText("2/200");
  expect(textarea).toHaveAttribute("aria-describedby", counter.id);
});
