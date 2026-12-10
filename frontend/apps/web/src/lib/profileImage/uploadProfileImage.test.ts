import { describe, expect, it } from "vitest";

import { profileImageResponseSchema } from "./uploadProfileImage";

describe("profileImageResponseSchema", () => {
  it("imageUrl이 없으면 실패한다", () => {
    expect(profileImageResponseSchema.safeParse({}).success).toBe(false);
  });
});
