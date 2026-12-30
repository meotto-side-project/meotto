# 멋토 모바일

```bash
# frontend/ 에서 실행
pnpm install

# frontend/apps/mobile/ 에서 실행
pnpm dev
```

터미널의 QR을 Expo Go로 열어 확인한다.

## 푸시 알림(Firebase) 설정

푸시 토큰은 Firebase(`@react-native-firebase/messaging`)로 받는다. Firebase 콘솔에서 받은 설정 파일 두 개를 `apps/mobile/` 바로 아래에 둔다.

- Android: `apps/mobile/google-services.json`
- iOS: `apps/mobile/GoogleService-Info.plist`

- 두 파일은 git에 올리지 않는다 (`.gitignore`에 있음).
- **두 파일이 모두 있어야** Firebase가 켜진다. 하나라도 없으면 Firebase 플러그인과 네이티브 링크(`react-native.config.js`)가 빠진 채 빌드되고, 앱은 웹에 `PUSH_TOKEN_RESULT`를 `unavailable`로 보낸다. 판정은 `plugins/firebaseFiles.js` 한 곳에서 한다.
- 파일을 넣거나 바꾸면 dev build를 다시 만든다 (`expo run:ios|android` 또는 `eas build`).
- Expo Go로는 원격 푸시를 받을 수 없다. 푸시 확인은 dev build로 한다.
- iOS는 Firebase 콘솔(프로젝트 설정 > 클라우드 메시징)에 APNs 인증 키(.p8)를 등록해야 푸시가 온다.

EAS 빌드에서는 파일을 file 환경 변수로 등록한다. 빌드 때 파일의 경로가 같은 이름의 환경 변수로 들어온다.

```bash
# frontend/apps/mobile/ 에서 실행 (environment는 eas.json 프로필에 맞춘다)
eas env:create --type file --name GOOGLE_SERVICES_JSON --value ./google-services.json --environment preview
eas env:create --type file --name GOOGLE_SERVICE_INFO_PLIST --value ./GoogleService-Info.plist --environment preview
```
