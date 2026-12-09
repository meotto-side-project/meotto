import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import SettingToggleRow from "./SettingToggleRow";

test("라벨 텍스트를 이름으로 가진 switch를 렌더링한다", () => {
  render(
    <SettingToggleRow label="칭찬 알림" checked onCheckedChange={() => {}} />,
  );

  expect(screen.getByRole("switch", { name: "칭찬 알림" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
});

test("누르면 반대 값으로 onCheckedChange를 호출한다", async () => {
  const onCheckedChange = vi.fn();
  render(
    <SettingToggleRow
      label="칭찬 알림"
      checked={false}
      onCheckedChange={onCheckedChange}
    />,
  );

  await userEvent.click(screen.getByRole("switch", { name: "칭찬 알림" }));

  expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
});

test("disabled면 aria-disabled로 표시하고 눌러도 호출하지 않으며 포커스는 유지된다", async () => {
  const onCheckedChange = vi.fn();
  render(
    <SettingToggleRow
      label="칭찬 알림"
      checked
      disabled
      onCheckedChange={onCheckedChange}
    />,
  );
  const toggle = screen.getByRole("switch", { name: "칭찬 알림" });

  await userEvent.click(toggle);

  expect(toggle).toHaveAttribute("aria-disabled", "true");
  expect(toggle).toHaveFocus();
  expect(onCheckedChange).not.toHaveBeenCalled();
});
