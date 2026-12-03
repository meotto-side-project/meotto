declare global {
  interface Window {
    __MEOTTO_AUTH_STATE__?: unknown;
  }
}

// 앱은 첫 로드 때 AUTH_STATE를 한 번만 보내므로 hydration 전에 붙는 리스너가 원본을 보관한다. React 모듈보다 먼저 실행되어 Zod를 쓸 수 없으니 검증은 useAuthState가 한다.
export const AUTH_STATE_BOOTSTRAP_SCRIPT = `(function () {
  var w = window;
  if (!w.ReactNativeWebView) return;
  var keep = function (event) {
    var data = event.data;
    var message = data;
    if (typeof data === "string") {
      try {
        message = JSON.parse(data);
      } catch (error) {
        return;
      }
    }
    if (message && message.type === "AUTH_STATE") {
      w.__MEOTTO_AUTH_STATE__ = data;
    }
  };
  w.addEventListener("message", keep);
  document.addEventListener("message", keep);
})();`;
