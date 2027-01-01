// Firebase가 꺼진 빌드에는 RNFB 네이티브가 링크되지 않으므로, 쓸 때만 모듈을 불러와 시작 시점에 평가되지 않게 한다.
// Jest는 동적 import를 실행하지 못해 테스트에서는 이 함수를 모킹한다.
export function loadMessaging() {
  return import("@react-native-firebase/messaging");
}
