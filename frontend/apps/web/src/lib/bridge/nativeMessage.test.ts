import { expect, test, vi } from "vitest";

import { listenNativeMessages, parseBridgeData } from "./nativeMessage";

test.each([
  ['{"type":"A"}', { type: "A" }],
  ["not json", null],
  [{ type: "A" }, { type: "A" }],
])("parseBridgeData(%j)는 %j를 돌려준다", (data, expected) => {
  expect(parseBridgeData(data)).toEqual(expected);
});

test("window와 document로 온 메시지를 모두 전달한다", () => {
  const handleData = vi.fn();
  const stop = listenNativeMessages(handleData);

  window.dispatchEvent(new MessageEvent("message", { data: "w" }));
  document.dispatchEvent(new MessageEvent("message", { data: "d" }));

  expect(handleData.mock.calls).toEqual([["w"], ["d"]]);
  stop();
});

test("document 이벤트가 window로 버블링돼도 한 번만 전달한다", () => {
  const handleData = vi.fn();
  const stop = listenNativeMessages(handleData);

  document.dispatchEvent(
    new MessageEvent("message", { bubbles: true, data: "d" }),
  );

  expect(handleData).toHaveBeenCalledTimes(1);
  stop();
});

test("해제하면 더 이상 전달하지 않는다", () => {
  const handleData = vi.fn();
  listenNativeMessages(handleData)();

  window.dispatchEvent(new MessageEvent("message", { data: "w" }));
  document.dispatchEvent(new MessageEvent("message", { data: "d" }));

  expect(handleData).not.toHaveBeenCalled();
});
