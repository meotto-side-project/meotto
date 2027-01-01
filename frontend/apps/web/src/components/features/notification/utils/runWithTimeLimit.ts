/** 작업이 끝나거나 제한 시간이 지나면 resolve한다. 작업의 실패는 무시하고, 시간이 지나면 signal을 취소한다. */
export const runWithTimeLimit = (
  task: (signal: AbortSignal) => Promise<void>,
  limitMs: number,
): Promise<void> =>
  new Promise((resolve) => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
      resolve();
    }, limitMs);

    void task(controller.signal)
      .catch(() => undefined)
      .then(() => {
        clearTimeout(timer);
        resolve();
      });
  });
