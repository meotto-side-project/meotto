export const parseBridgeData = (data: unknown): unknown => {
  if (typeof data !== "string") {
    return data;
  }
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

export const listenNativeMessages = (
  handleData: (data: unknown) => void,
): (() => void) => {
  // 웹뷰 구현에 따라 메시지가 window 또는 document로 오고, document 이벤트는 window로 버블링될 수 있어 같은 이벤트를 한 번만 처리한다.
  const handled = new WeakSet<Event>();

  const handleMessage = (event: Event) => {
    if (!(event instanceof MessageEvent) || handled.has(event)) {
      return;
    }
    handled.add(event);
    handleData(event.data);
  };

  window.addEventListener("message", handleMessage);
  document.addEventListener("message", handleMessage);

  return () => {
    window.removeEventListener("message", handleMessage);
    document.removeEventListener("message", handleMessage);
  };
};
