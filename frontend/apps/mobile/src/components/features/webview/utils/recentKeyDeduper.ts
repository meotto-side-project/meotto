export type RecentKeyDeduper = {
  // 처음 보거나 windowMs가 지난 키면 true를 돌려주고 기록한다.
  accept: (key: string, now: number) => boolean;
};

export function createRecentKeyDeduper(windowMs: number): RecentKeyDeduper {
  let lastKey: string | null = null;
  let lastAt = 0;
  return {
    accept(key, now) {
      if (key === lastKey && now - lastAt < windowMs) {
        return false;
      }
      lastKey = key;
      lastAt = now;
      return true;
    },
  };
}
