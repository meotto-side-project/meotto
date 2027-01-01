import { createRecentKeyDeduper } from "@/components/features/webview/utils/recentKeyDeduper";

describe("createRecentKeyDeduper", () => {
  it("처음 보는 키는 받는다", () => {
    const deduper = createRecentKeyDeduper(3000);
    expect(deduper.accept("/", 0)).toBe(true);
  });

  it("시간 안에 같은 키가 다시 오면 막는다", () => {
    const deduper = createRecentKeyDeduper(3000);
    deduper.accept("/new-letters?stampId=1", 1000);
    expect(deduper.accept("/new-letters?stampId=1", 3999)).toBe(false);
  });

  it("시간이 지나면 같은 키도 다시 받는다", () => {
    const deduper = createRecentKeyDeduper(3000);
    deduper.accept("/", 1000);
    expect(deduper.accept("/", 4000)).toBe(true);
  });

  it("다른 키는 바로 받는다", () => {
    const deduper = createRecentKeyDeduper(3000);
    deduper.accept("/new-letters?stampId=1", 1000);
    expect(deduper.accept("/new-letters?stampId=2", 1001)).toBe(true);
  });

  it("막힌 키는 기록 시각을 늘리지 않는다", () => {
    const deduper = createRecentKeyDeduper(3000);
    deduper.accept("/", 0);
    expect(deduper.accept("/", 2000)).toBe(false);
    expect(deduper.accept("/", 3000)).toBe(true);
  });
});
