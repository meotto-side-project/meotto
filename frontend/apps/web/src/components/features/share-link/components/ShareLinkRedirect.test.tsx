import { render } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import ShareLinkRedirect from "./ShareLinkRedirect";

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));

test("마운트되면 지정한 경로로 replace 이동한다", () => {
  render(<ShareLinkRedirect to="/send/abc" />);

  expect(replace).toHaveBeenCalledWith("/send/abc");
});
