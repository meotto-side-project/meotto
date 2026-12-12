# Plan: 스플래시 · 온보딩 · 인증

- Spec: docs/specs/auth-onboarding.md
- F-ID: F-01 ~ F-04
- 상태: approved (2026-12-10 소셜 토큰 요청 브리지 갱신 승인: `T-F03-07`, `T-F03-13`, `T-F03-14`. 2026-12-12 네이버 추가 승인: `T-F03-15`, `T-F03-16`)
- 선행 Plan: (없음) 소프트 가정: `send-stamp`(F-24), `home`(F-10~F-12, F-16)
- Linear 상위 이슈: FE MEO-43, BE MEO-26 (기존 이슈 재사용)

## 선행 Plan과 가정
| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| send-stamp (F-24) | 소프트 | 미작성(순서상 이후) | 공유 링크 진입 후 이동할 토마토 보내기 라우트가 있다. 라우트 경로는 `send-stamp` Plan이 정한다. 선행 방향은 `send-stamp`의 `T-F24-02`가 `T-F04-02`를 선행으로 두는 한쪽뿐이다(순환 방지). `T-F04-02`는 이동할 경로를 가정으로 두고 먼저 만든다 |
| home (F-10~F-12) | 소프트 | 미작성(순서상 이후) | 로그인 성공 후 이동할 회원 홈 라우트(`/`)가 있다 |
| mypage-settings (`T-F40-04`, C-1, C-3) | 소프트 | approved, BE 일부 구현됨 | 가입 프로필 설정 화면이 `GET /api/members/me`(C-1), `POST /api/members/me/profile-image`(C-3)와 사진 선택 브리지(`T-F40-04`)를 같이 쓴다. `mypage-settings`가 이 Plan을 하드 선행으로 두므로 이 Plan 쪽은 소프트로만 걸고, `T-F40-04`의 선행에는 이 Plan의 Task를 두지 않는다(순환 방지) |
| design-system | 하드(문서) | 구현 대상 아님 | 색상·타이포·버튼 토큰은 `docs/specs/design-system.md` 기준으로 쓴다 |

## 결정 사항
- 로그인 상태 유지: 토큰은 HttpOnly 쿠키가 맡고, 네이티브는 로그인 성공 시 웹이 보낸 `AUTH_LOGIN_SUCCESS`로 로그인 플래그만 저장한다. 앱은 시작할 때 이 플래그로 분기하고 `AUTH_STATE`로 웹에 전달한다.
- 로그인 플래그 보정(MEO-96·MEO-94, 2026-12-03 승인): 웹은 세션이 끝난 것이 확정될 때(로그아웃 성공, 회원탈퇴 성공, 토큰 재발급 실패) 앱에 `AUTH_LOGOUT`을 보내고, 앱은 로그인 플래그를 지운다. `AUTH_STATE`는 화면 접근 판단에 쓰지 않고, 웹이 앱에 상태를 다시 요청하는 `WEB_READY`는 두지 않는다.
- 닉네임의 길이·허용 문자 제한을 확정한다: 2~10자, 한글/영문/숫자/공백만 허용(이모지·특수문자 금지). `mypage-settings` Plan에서 먼저 확정한 규칙과 동일하다(`MemberErrorCode.INVALID_NICKNAME`). 사진 선택은 네이티브 앨범으로 확정한다(아래 항목).
- 공유 링크 경로 형식을 확정한다: `https://meotto.io.kr/s/{token}`. 토큰 기반 경로라 아이디(handle)를 노출하지 않는다.
- 공유 링크 토큰의 무효·만료 처리를 확정한다: **만료 없음**(TTL 없이 영구 유효), **재발급 기능 없음**(MVP 범위에 토큰 재설정 액션을 두지 않음). 회원이 탈퇴(소프트 삭제)하면 그 토큰만 자연히 무효가 된다. 토큰은 회원당 하나(get-or-create 방식으로 발급, `mypage-settings` C-6이 재사용)이며, 생성·보관 비용은 기존 MySQL 컨테이너에 문자열 한 줄을 더하는 수준이라 추가 금전적 비용이 들지 않는다.
- 가입 프로필 설정 화면(Figma 11/16, Spec 반영): 화면 라벨은 `이름`(서버 필드 `nickname`), 멋토 아이디는 C-2 제안값을 입력창에 미리 채워 보여준다(placeholder 아님, `@` 없음), 사진은 네이티브 사진 선택(앨범)이며 비율 제한은 없다, 가입 `완료` 후 홈으로 이동, 이미 가입을 마친 회원은 접근하면 홈으로 이동, 입력값 오류는 해당 입력창 아래 문구 + 빨간 계열 테두리, 서버 오류(5xx, 네트워크 실패)는 토스트.
- 스플래시 이후 분기(MEO-45): 네이티브는 `loggedIn`, `onboardingSeen` 플래그를 `expo-secure-store`에 저장한다. 시작 경로는 `loggedIn` → `/`, `onboardingSeen` → `/login`, 둘 다 없으면 `/onboarding`이다. `onboardingSeen`은 웹뷰가 `/login`에 처음 도달할 때 저장한다(새 브리지 메시지 없음). 스플래시는 검정 배경 + Meotto 로고(Figma 11/02)이며 웹뷰 첫 로드가 끝나면 숨긴다.
- 사진 선택 브리지: 앱은 사진만 골라 주고 업로드는 웹이 한다. 웹이 `PICK_PROFILE_IMAGE`를 보내면 앱이 줄인 JPEG를 base64로 `PROFILE_IMAGE_PICKED`에 담아 돌려주고, 웹이 `profile-image`로 올려 받은 `imageUrl`을 미리보기와 `C-3`의 `profileImageUrl`에 쓴다(계약은 아래 "웹뷰 브리지 메시지 계약"). 웹 쪽 사진 선택 코드는 프로필 변경 시트(`mypage-settings` T-F40-03)와 함께 쓰도록 `frontend/apps/web/src/lib/profileImage/`에 있다(MEO-74에서 `features/auth`에서 옮김).
- 오류 문구: 이름 규칙 위반 "이름은 2~10자의 한글, 영문, 숫자, 공백만 쓸 수 있어요.", 아이디 형식 오류 "아이디는 3~30자의 영문, 숫자, 마침표(.), 밑줄(_)만 쓸 수 있고 마침표는 처음·끝·연속으로 쓸 수 없어요.", 아이디 중복 "이미 사용 중인 아이디예요.", 서버 오류 토스트 "잠시 후 다시 시도해 주세요."(3초), 사진 권한 거부(`denied`) 토스트 "사진 접근 권한이 필요해요.", 사진 선택 실패(`error`) 토스트 "사진을 불러오지 못했어요.", 취소(`cancelled`)는 안내 없음. 권한 거부 시 설정 앱 열기 버튼은 두지 않는다(새 브리지 메시지가 필요해 이후 별도 기능으로, 2026-12-09 결정)

- 소셜 토큰 요청 브리지(MEO-47, 2026-12-10 사용자 확정):
  - 카카오는 네이티브 카카오 SDK로 액세스 토큰을 받는다. 웹 OAuth는 쓰지 않으므로 C-1과 BE는 바뀌지 않는다. 카카오톡 앱이 없을 때 카카오계정 로그인으로 넘어가는 것은 SDK에 맡긴다.
  - Apple은 iOS에서만 네이티브 Apple 로그인으로 `identityToken`을 받는다. `aud`는 앱 bundle ID라 BE의 `apple.bundle-id` 검증을 그대로 통과한다. Android 앱에서는 Apple 버튼을 숨긴다.
  - 일반 브라우저(앱 밖)는 소셜 로그인을 지원하지 않고 로그인 버튼 위 안내 자리(기존 실패 문구와 같은 `role="alert"` 자리)에 "멋토 앱에서 로그인해 주세요."를 보여 준다(2026-12-10 사용자 확정). 웹 OAuth로 지원하려면 BE 변경(카카오 인가 코드 교환, Apple 여러 `aud` 허용)과 탭 간 재발급 공유가 필요해 이후 별도 기능으로 둔다.
  - 네이버(2026-12-12 사용자 확정): 네이버 로그인 검수를 받기 위해 로그인 화면의 `네이버로 시작하기` 버튼을 활성화한다. 카카오와 같은 흐름으로, 앱의 네이티브 네이버 SDK가 액세스 토큰을 받아 웹이 C-1 `/api/auth/naver { accessToken }`을 부른다. 브리지 `provider`에 `naver`를 추가한다. BE(`T-F03-12`, #156)는 구현됐고, 앱 SDK(`T-F03-16`)가 들어오기 전에는 앱이 응답하지 않거나(`T-F03-07` 이전) `unavailable`로 실패 문구가 뜬다.
  - 계약은 아래 "웹뷰 브리지 메시지 계약"의 `REQUEST_SOCIAL_TOKEN`/`SOCIAL_TOKEN_RESULT`. 진행 중 재요청은 무시하고, 결과는 같은 출처 페이지에만 보낸다.
  - 이 브리지가 없는 옛 앱 버전은 고려하지 않는다(스토어 출시 전). 웹은 응답 시간 제한을 두지 않는다.
  - 앱 식별값: iOS `bundleIdentifier`와 Android `package`는 `com.meotto`(BE `APPLE_BUNDLE_ID` 기본값과 같음), 앱 scheme은 `meotto`. 카카오 네이티브 앱 키는 `EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY` 환경 변수로 받고 값은 나중에 넣는다. 카카오 개발자 콘솔에 iOS bundle ID와 Android package·키 해시를 등록해야 한다.
  - 외부 URL 처리: 웹뷰 안에서는 같은 출처만 연다(현행 유지). 그 밖의 URL은 `https:`, `itms-apps:`, `market:`만 시스템으로 넘기고 나머지(`http:`, `intent:`, `tel:`, 다른 앱 커스텀 스킴 등)는 막는다.

## 기술 설계
- 인증의 중심은 `Member`다. 소셜 로그인(카카오·Apple·네이버)으로 가입과 로그인을 처리하고, 응답의 `needsProfileSetup`으로 프로필 입력 화면 진입 여부를 가른다. 신규 회원은 `C-3`으로 프로필을 완료해야 가입이 끝난다. 네이버는 BE 구현은 가능하지만(네이버 개발자센터 멤버관리에 테스터 등록만으로 "개발중" 상태에서 동작), 공개 서비스 전환은 네이버 로그인 검수 통과 후다(`T-F03-12` 참고).
- **가입 이탈·재로그인 처리 확정**: `needsProfileSetup`은 "이번에 회원이 새로 생성됐는지"가 아니라 "`handle`이 아직 없는지"로 계산한다. `handle`은 가입 완료 API(`C-3`)를 통과해야만 채워지므로, 프로필 입력 중 이탈했다가 나중에 다시 로그인해도 `handle`이 null이면 그대로 `needsProfileSetup: true`가 와서 다시 프로필 화면으로 보낼 수 있다. 프로필 설정 화면의 뒤로가기는 별도 "가입 취소" API 없이 로그인 화면으로만 이동하면 된다(서버의 부분 가입 상태는 그대로 두고, 다음 로그인 때 이 필드가 다시 안내한다).
- 같은 이유로 `mypage-settings` `GET /api/members/me`(C-1) 응답에도 `profileCompleted`(`handle != null`) 필드를 추가해, 로그인 API를 다시 타지 않고 쿠키로만 앱이 재시작되는 경우에도 프로필 완료 여부를 판단할 수 있게 한다.
- 아이디(`@아이디`) 랜덤 제안은 가입 전에 호출되는 `C-2`가 담당한다. 아이디 유일성은 `C-3`에서 DB 유니크 제약과 서비스 검증으로 보장한다.
- 가입 프로필 입력 화면의 사진 선택은 `mypage-settings` `POST /api/members/me/profile-image`를 그대로 재사용한다. FE가 사진을 먼저 그 API로 업로드해 `imageUrl`을 받고, 그 값을 `C-3`의 `profileImageUrl`에 담아 보낸다. 이 엔드포인트는 로그인(인증)이 필요한데, 소셜 로그인(`C-1`) 시점에 신규 회원도 이미 토큰이 발급되므로(아래 "토큰 전달 방식 확정") 프로필 입력 화면에서도 인증된 상태로 호출할 수 있다.
- **토큰 전달 방식 확정**: `access_token`/`refresh_token` 둘 다 HttpOnly·Secure·SameSite=None 쿠키로 전달한다. 응답 본문에는 토큰 값이 들어가지 않는다 (`global/security/jwt`, `cookie` 기존 구현 그대로). `httpOnly` 쿠키는 클라이언트 JS/네이티브가 값을 직접 읽을 수 없으므로, 네이티브 보안 저장소로 토큰 "값"을 옮기는 방식은 애초에 불가능하다 — 네이티브 쪽은 웹뷰의 쿠키 저장소가 요청마다 자동으로 쿠키를 붙이는 것에 의존하게 된다. 따라서 네이티브는 토큰이 아니라 로그인 플래그만 보관한다(위 "결정 사항").
- **가입 완료 판단(FE 사용 규칙)**: 로그인 직후에는 `C-1`의 `needsProfileSetup`, 앱이 로그인 API를 거치지 않고 쿠키로만 켜질 때는 `GET /api/members/me`(`mypage-settings` C-1)의 `profileCompleted`로 프로필 설정 화면과 홈을 가른다(`needsProfileSetup=true` 또는 `profileCompleted=false`이면 프로필 설정 화면). 프로필 설정 화면의 이름 입력창은 비워서 시작하고(Figma 시안, 소셜 닉네임이 이름 규칙에 어긋날 수 있어 `/me`의 `nickname`을 채우지 않는다), 사진 초기값만 `/me`의 `profileImageUrl`로 채운다. BE 구현은 완료(#103)했고 Swagger 반영 시점에 `isNewMember`를 쓰던 FE(MEO-54)를 `needsProfileSetup`으로 바꾼다.
- **프로필 설정 화면 접근 가드**: 라우트 진입 시 `GET /api/members/me`의 `profileCompleted`가 `true`이면 홈으로 이동한다.
- **오류 처리(FE)**: `INVALID_NICKNAME`(400)은 이름 입력창, `HANDLE_DUPLICATED`(409)·`INVALID_HANDLE`(400)은 아이디 입력창 아래에 문구와 빨간 테두리로 보여준다. 5xx와 네트워크 실패는 토스트로 안내하고 입력값은 유지한다. `ALREADY_SIGNED_UP`(409)은 동시 가입이나 연타로만 생기므로 가입이 이미 끝난 것으로 보고 홈으로 이동한다.
- 스플래시는 웹뷰가 뜨기 전에 보여야 하므로 네이티브(`FE-mobile`)다. 온보딩·로그인 화면은 웹(`FE-web`)이다. 공유 링크 진입(F-04)은 일반 브라우저에서도 열려야 하므로 웹이다.
- 앱 설치 여부 분기, 딥링크 처리는 네이티브 몫이다(`T-F04-03`).
- **소셜 토큰 요청(웹, `T-F03-13`)**: `requestSocialToken`의 자리표시 값을 브리지 요청으로 바꾼다. 웹이 `REQUEST_SOCIAL_TOKEN`을 보내고 `SOCIAL_TOKEN_RESULT`를 기다린다(`subscribeProfileImagePicked`와 같은 방식으로 `lib/bridge/`에 구독 함수, `window`·`document` 둘 다 수신, Zod로 검증하고 계약 밖 메시지는 무시). 요청한 `provider`와 결과의 `provider`가 같을 때만 받는다. `success`면 기존처럼 C-1을 부르고, `cancelled`는 안내 없이 버튼만 다시 켜고, `error`·`unavailable`은 기존 실패 문구("로그인에 실패했어요. 다시 시도해 주세요.")를 보여 준다. 결과를 기다리는 동안과 C-1 요청 중에는 버튼을 비활성으로 둔다(연타 방지). `window.ReactNativeWebView`가 없으면(앱 밖) 요청하지 않고 앱 안내를 보여 준다. Android 웹뷰(User-Agent로 판별)에서는 Apple 버튼을 그리지 않는다. 앱도 Android에서 Apple 요청을 받으면 `unavailable`을 돌려 이중으로 막는다.
- **소셜 SDK 연동(앱, `T-F03-07`)**: `AppWebView.handleMessage`에 `REQUEST_SOCIAL_TOKEN`을 추가하고, 사진 선택처럼 진행 중 ref로 중복 요청을 무시한다. 카카오 SDK 후보는 `@react-native-seoul/kakao-login`, Apple은 `expo-apple-authentication`이다(둘 다 의존성 추가 승인 필요, 구현 시 Expo 58 호환과 config plugin을 확인). 네이티브 SDK가 들어가므로 Expo Go가 아니라 dev build로 확인한다. 앱 키를 환경 변수로 읽으려면 `app.json`을 `app.config.ts`로 바꾸거나 config plugin 인자로 넘겨야 한다. 앱은 받은 토큰을 저장하지 않고 웹에 넘기기만 한다(토큰 보관 없음, 로그인 유지는 HttpOnly 쿠키).
- **외부 URL 허용 목록(앱, `T-F03-14`)**: `handleShouldStartLoad`에서 같은 출처와 `about:blank`가 아닌 URL은 스킴을 확인해 `https:`, `itms-apps:`, `market:`만 `Linking.openURL`로 넘긴다. iOS에서 다른 출처의 iframe 로드도 이 콜백으로 오지만, 지금 웹은 외부 iframe을 쓰지 않으므로 별도 처리하지 않는다(쓰게 되면 `isTopFrame === false`는 통과시킨다).
- **`AUTH_STATE` 수신(웹, MEO-96, 보류)**: 웹에서 수신값을 쓰는 곳이 없어 구현하지 않는다(2026-12-03 결정). 한 번 구현했던 커밋 `c04e07f`를 `4d071f2`로 되돌렸으며, 사용처가 생기면 그 커밋을 되살려 재개한다. 아래는 재개할 때의 설계다. 앱은 웹뷰 첫 로드가 끝날 때 `{ type: "AUTH_STATE", payload: { loggedIn } }`(JSON 문자열)을 **한 번만** 보낸다. 웹은 `frontend/apps/web/src/lib/bridge/`에 수신부를 둔다(송신 `postToNative`와 같은 폴더).
  - **메시지 놓침 방지**: hydration 뒤 `useEffect`에서 리스너를 붙이면 이미 지나간 메시지를 놓칠 수 있다. 루트 레이아웃 `<head>`에 일반 인라인 `<script>`(`lib/bridge/authStateBootstrapScript.ts`)로 최소 리스너를 먼저 붙여(`next/script`의 `beforeInteractive` 인라인은 Next 16 App Router에서 런타임 청크를 받은 뒤 실행되므로 쓰지 않는다) 마지막 `AUTH_STATE`를 모듈 밖 저장소에 보관하고, React는 `useSyncExternalStore`로 그 값을 구독한다. 이렇게 하면 리스너가 늦어도 값이 남는다. 앱은 `onLoad`(페이지 로드 완료) 시점에 보내므로 초기 스크립트에서 붙인 리스너가 먼저 준비된다. 웹이 앱에 상태를 다시 요청하는 메시지(`WEB_READY`)는 두지 않는다(아래 "상태 사용처" 참고, 놓쳐도 피해가 없음). 나중에 이 값이 중요해지면 요청 메시지 대신 앱이 페이지 스크립트보다 먼저 값을 넣는 방식(`injectedJavaScriptBeforeContentLoaded`)을 검토한다.
  - **수신 대상**: iOS와 Android에서 이벤트가 `window`와 `document` 중 어디로 오는지 실기기로 확인해야 한다(확인 필요). 확인 전에는 둘 다에 붙이고 중복 수신은 무시한다.
  - **검증과 무시**: 수신 문자열은 `JSON.parse` 실패와 Zod 검증 실패를 모두 무시한다. 계약에 없는 `type`도 무시한다(에러를 던지지 않는다). `NativeBridgeMessage`처럼 수신용 메시지 Zod 스키마를 `lib/bridge/`에 둔다.
  - **상태 값**: `useAuthState`는 네 값 중 하나를 돌려준다. `outside-app`(일반 브라우저, `window.ReactNativeWebView` 없음. 리스너도 붙이지 않음), `pending`(앱 안이지만 아직 메시지를 받기 전), `loggedIn`, `loggedOut`. 앱 밖과 아직 못 받은 상태를 구분하기 위해서다.
  - **상태 사용처: 화면 접근 판단에는 쓰지 않는다(결정)**: 로그인 여부의 기준은 서버(HttpOnly 쿠키)다. 앱은 이미 같은 플래그로 첫 화면(홈/로그인/온보딩)을 골라 웹을 열고(`frontend/apps/mobile/src/components/features/webview/utils/resolveStartPath.ts`), 플래그는 쿠키가 만료돼도 남을 수 있어 화면 접근 판단 기준으로 믿을 수 없다. 보호 화면 접근은 서버 응답으로 판단한다(401이면 재발급을 시도하고, 재발급도 실패하면 로그인 화면으로 보낸다. 아래 `AUTH_LOGOUT` 참고). 이 Task는 값을 받아 보관하고 읽는 훅(`useAuthState`)까지만 만들고 화면에는 연결하지 않는다.
  - **앱 플래그 보정(`AUTH_LOGOUT`)**: 쿠키가 만료됐는데 플래그가 남으면 앱은 계속 홈으로 연다. 지금 앱에는 플래그를 지우는 기능이 없다(`frontend/apps/mobile/src/lib/storage/flags.ts`). 웹은 세션 종료가 확정될 때만 `AUTH_LOGOUT`을 보낸다.
    - **401 하나로는 보내지 않는다**: access token은 30분, refresh token은 7일이다(`application.yml`). 30분마다 오는 401은 정상이고 재발급(C-5)으로 풀린다. 서버는 access token이 만료돼도 무효여도 똑같이 401 `INVALID_TOKEN`으로 응답한다(JWT 필터가 만료 예외를 삼키고 `CustomAuthenticationEntryPoint`가 `INVALID_TOKEN`을 쓴다). 클라이언트는 `EXPIRED_TOKEN`을 받을 수 없으므로 에러 이름이 아니라 상태코드 401로 재발급 여부를 정한다. 여기서 플래그를 지우면 refresh token이 살아 있어도 다음 앱 실행 때 로그인 화면이 열린다.
    - **웹 API 클라이언트의 재발급**: 지금 웹 클라이언트(`frontend/apps/web/src/lib/api/client.ts`)는 401을 그대로 던지고 재발급을 하지 않는다. 401을 받으면 C-5를 한 번 호출하고 원래 요청을 한 번 다시 보낸다. 동시에 여러 요청이 401을 받아도 재발급은 한 번만 하고 결과를 공유한다. 로그인(C-1)과 재발급(C-5) 요청 자체의 401은 재발급하지 않는다(무한 반복 방지). 로그아웃(C-7)은 인증이 필요한 경로(`SecurityConfig`)라 access token이 만료되면 401이 오므로 다른 요청처럼 재발급 대상에 넣는다.
    - **보내는 시점**: ① 재발급 실패: C-5가 4xx로 실패하면 이름과 관계없이 세션 종료로 본다(`REFRESH_TOKEN_NOT_FOUND`·`INVALID_REFRESH_TOKEN` 401, `MISSING_COOKIE` 400, 탈퇴 회원 `MEMBER_NOT_FOUND` 404 등). 네트워크 오류와 5xx는 세션 종료가 아니므로 보내지 않는다(잠깐 끊겼다고 로그아웃 처리되지 않게). ② 로그아웃(C-7) 성공, 또는 재발급 후에도 C-7이 401·재발급 실패로 끝난 경우(이미 세션이 없으므로 로그아웃된 것으로 본다). ③ 회원탈퇴(`mypage-settings` C-8) 성공. ①은 `T-F03-09`가, ②는 `mypage-settings` `T-F44-02`가, ③은 `mypage-settings` `T-F45-02`가 `T-F03-09`의 전송 함수 `notifyNativeLogout()`(`frontend/apps/web/src/lib/bridge/notifyNativeLogout.ts`)을 호출한다. 호출부가 받는 401은 "재발급까지 실패해 세션이 끝났다"는 뜻이다(재발급이 네트워크 오류·5xx로 실패하면 그 오류가 그대로 온다). 일반 브라우저(앱 밖)에서는 전송하지 않는다(`postToNative`가 이미 처리).
    - **로그인 화면 이동은 이 Task 범위가 아니다**: 재발급 실패 후 로그인 화면으로 보내는 보호 경로 처리는 `mypage-settings` `T-F44-02`(보호 경로 접근 차단)가 맡는다. `T-F03-09`는 재발급 실패를 알 수 있게 오류(`ApiError`)를 그대로 던진다.
    - **앱**: 같은 출처(웹 origin)에서 온 메시지만 처리한다(기존 `handleMessage`의 `isSameOrigin` 검사 유지, 다른 사이트가 플래그를 지우지 못하게). `AUTH_LOGOUT`을 받으면 `loggedIn` 플래그를 지우고 `AUTH_STATE`용 값(`loggedInRef`)도 `false`로 바꾼다. 화면 이동은 웹이 하므로 앱은 웹뷰를 다시 열지 않는다.
  - **재설치 시 플래그 초기화(`T-F03-11`, MEO-94, 2026-12-03 승인)**: iOS는 앱을 지웠다 다시 깔아도 Keychain(`expo-secure-store`)에 `loggedIn`·`onboardingSeen`이 남아, 쿠키가 없는데 홈에서 시작한다. 앱을 지우면 같이 지워지는 문서 폴더(`expo-file-system`)에 설치 표시 파일을 두고, Keychain에도 "설치 표시를 남긴 적 있음" 키를 둔다.
    - 시작할 때(플래그를 읽기 전) Keychain 키는 있는데 파일이 없으면 재설치로 보고 `loggedIn`·`onboardingSeen`을 모두 지운다(새로 설치한 앱처럼 온보딩부터). 그다음 파일과 Keychain 키를 다시 쓴다.
    - 둘 다 없으면 새 설치이거나 이 기능이 들어간 버전으로의 첫 업데이트다. 업데이트 사용자의 로그인을 풀지 않도록 지우지 않고 표시만 쓴다.
    - 파일·Keychain 읽기 실패는 지우지 않는 쪽으로 처리한다(잘못 지우면 로그인이 풀리고, 남으면 401·재발급 실패 때 `AUTH_LOGOUT`으로 바로잡힌다).
    - `expo-file-system`은 `expo` 58이 이미 의존해 앱 빌드에 들어 있으며, `apps/mobile` 직접 의존성으로 추가한다(승인됨).

## 프론트엔드 범위
- web: 온보딩 3장, 로그인 화면, 가입 프로필 입력 화면, 공유 링크 진입 라우트, 공통 API 클라이언트·인증 상태, MSW 구성(저장소 전체에서 한 번)
- mobile: 네이티브 스플래시와 시작 분기, 소셜 로그인 SDK 연동(카카오, iOS Apple)과 토큰 요청 브리지(토큰 보관 없음), 외부 URL 허용 목록, 딥링크·앱스토어 분기, 프로필 사진 네이티브 선택 브리지(`mypage-settings`의 `T-F40-04`가 담당, 가입 화면도 같은 브리지를 쓴다)

## 백엔드 범위
- 도메인/패키지: `domain/member`(회원 Entity, 아이디 제안·중복 검증), `domain/auth`(소셜 로그인, 토큰 발급), `domain/sharelink`(공유 링크 해석)

## 데이터 모델 변경 (승인 필요)
| 대상 | 변경 | 비고 |
|---|---|---|
| `member` 테이블 | 신규: id, provider, provider_id, nickname, handle(유니크), profile_image_url, notification_enabled, board_public, sent_praise_visibility, last_active_at + BaseEntity 컬럼 | 제안. `(provider, provider_id)` 유니크. 설정 컬럼은 `mypage-settings`, `notifications`가 쓰며 기본값은 해당 Plan의 보류 질문에 걸린다. 이 Plan에서는 컬럼만 만든다 |
| `share_link` 테이블 | 신규: id, member_id(유니크), token(유니크) + BaseEntity 컬럼 | 승인·구현 완료(`V3__init_share_link.sql`). 링크 경로 형식(`https://meotto.io.kr/s/{token}`). 회원당 토큰 하나, TTL 없음, 재발급 없음 — 회원 탈퇴 시에만 자연히 무효 |

## API 계약
| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | POST | `/api/auth/kakao` body `{ accessToken }` (카카오) / `/api/auth/apple` body `{ identityToken }` (애플) / `/api/auth/naver` body `{ accessToken }` (네이버, 구현됨: `T-F03-12`, #156) | 없음 | provider별 엔드포인트로 분리 구현 (범용 `/api/auth/login/{provider}` 안은 폐기) | 200 `{ needsProfileSetup, memberId }`(`isNewMember`에서 이름·의미 변경: "`handle`이 아직 없는지" 기준). 토큰은 응답 본문에 없고 `access_token`/`refresh_token` HttpOnly 쿠키로 전달 | `INVALID_KAKAO_TOKEN`(401) / `INVALID_APPLE_TOKEN`(401) / `INVALID_NAVER_TOKEN`(401) | F-03 | 확정 (구현 기준으로 Plan 반영, FE 확인 완료) |
| C-2 | GET | /api/members/handle-suggestion | 없음 | - | 200 `{ handle }` | - | F-03 | 확정 |
| C-3 | POST | /api/members/me/signup-profile | 필요 | `{ nickname, handle, profileImageUrl? }`. 닉네임은 2~10자 한글/영문/숫자/공백만 허용, 아이디는 3~30자 영문/숫자/./_(마침표 연속·시작·끝 금지) | 201 없음 | `HANDLE_DUPLICATED`(409): 아이디 중복 / `INVALID_NICKNAME`(400) / `INVALID_HANDLE`(400) / `ALREADY_SIGNED_UP`(409): 이미 `handle`이 있는 회원이 다시 호출 | F-03 | 확정 |
| C-4 | GET | /api/share-links/{token} | 없음 | - (경로의 `{token}`은 `https://meotto.io.kr/s/{token}` 링크에서 추출) | 200 `{ receiverId, receiverNickname }` | `SHARE_LINK_NOT_FOUND`(404): 토큰이 DB에 없음(존재 자체 안 함). `SHARE_LINK_INVALID`(410): 토큰은 있으나 소유 회원이 탈퇴(소프트 삭제)됨 | F-04 | 확정 |
| C-5 | POST | /api/auth/reissue | `refresh_token` 쿠키 | - | 204 없음. 새 `access_token`/`refresh_token` 쿠키 | `REFRESH_TOKEN_NOT_FOUND`(401) / `INVALID_REFRESH_TOKEN`(401) / `MISSING_COOKIE`(400): 쿠키 없음 / `MEMBER_NOT_FOUND`(404): 탈퇴 회원 | F-03 | 확정 (이미 구현됨: `AuthController.reissue()`. Swagger `POST /api/auth/reissue` 응답 204 확인, 에러는 `AuthErrorCode`·`GlobalExceptionHandler` 코드 기준) |

- 공통: 응답 상태코드와 오류 형식은 backend/CLAUDE.md의 "API 응답 표준"을 따른다 (`{ name, message }`).
- 새 필드와 경로는 모두 Spec에 없는 설계(제안)이므로 승인 대상이다. 보류 행은 필드가 예상 형태이며 승인 대상이 아니다.
- 앱 내 로그아웃은 `mypage-settings` C-7이다.

## 웹뷰 브리지 메시지 계약
| 방향 | type | payload | 용도 | 상태 |
|---|---|---|---|---|
| 웹 → 네이티브 | `AUTH_LOGIN_SUCCESS` | 없음 (`{ type }`만) | 로그인 성공 알림. 네이티브가 "로그인했음" 플래그를 저장한다. 토큰은 HttpOnly 쿠키라 payload에 없음 | 확정 |
| 네이티브 → 웹 | `AUTH_STATE` | `{ loggedIn }` | 시작 시 네이티브 플래그 기준 로그인 상태 전달. 실제 메시지는 `{ type: "AUTH_STATE", payload: { loggedIn } }`이고, 앱은 웹뷰 첫 로드가 끝날 때(`onLoad`) **한 번만** 보낸다. 웹 수신부는 그보다 먼저 리스너를 붙여야 하며(hydration 뒤 `useEffect`면 놓칠 수 있음), 수신 이벤트가 iOS·Android에서 `window`/`document` 중 어디로 오는지 확인한다 | 확정. 쿠키가 만료됐는데 플래그가 남는 경우는 `AUTH_LOGOUT`으로 보정한다(재발급 실패·로그아웃 시) |
| 웹 → 네이티브 | `AUTH_LOGOUT` | 없음 (`{ type }`만) | 세션 종료 확정 알림. 웹은 로그아웃(C-7) 성공(또는 이미 세션이 없어 C-7이 401로 끝남), 회원탈퇴(`mypage-settings` C-8) 성공, 토큰 재발급(C-5) 4xx 실패 때만 보낸다. 401 하나, 네트워크 오류, 5xx로는 보내지 않는다. 앱은 받으면 로그인 플래그를 지워 다음 실행 때 로그인 화면(온보딩을 봤으면) 또는 온보딩을 연다 | 확정 (2026-12-03 승인) |
| 웹 → 네이티브 | `PICK_PROFILE_IMAGE` | 없음 | 프로필 사진 네이티브 선택(앨범) 요청. 가입 프로필 설정 화면과 프로필 변경 시트가 같이 쓴다 | 확정 |
| 네이티브 → 웹 | `PROFILE_IMAGE_PICKED` | `{ status: "picked", mimeType: "image/jpeg", base64: string }` / `{ status: "cancelled" }` / `{ status: "denied" }`(사진 접근 권한 거부) / `{ status: "error" }` | 선택 결과. 앱은 사진을 긴 변 1024px로 줄이고 JPEG로 변환(HEIC 포함)해서 보낸다. 웹이 이 값을 파일로 만들어 `mypage-settings` C-3(`POST /api/members/me/profile-image`)로 업로드한다. 앱은 업로드하지 않는다(토큰이 HttpOnly 쿠키라 네이티브가 읽을 수 없음) | 확정 |
| 웹 → 네이티브 | `REQUEST_SOCIAL_TOKEN` | `{ provider: "kakao" \| "apple" \| "naver" }` | 소셜 SDK 로그인 요청. 로그인 화면 버튼이 보낸다. 앱은 같은 출처 메시지만 처리하고, 진행 중인 요청이 있으면 새 요청을 무시한다 | 확정 (2026-12-10 사용자 확정) |
| 네이티브 → 웹 | `SOCIAL_TOKEN_RESULT` | `{ provider, status: "success", token: string }` / `{ provider, status: "cancelled" }` / `{ provider, status: "unavailable" }`(이 플랫폼에서 지원 안 함, 예: Android에서 `apple`) / `{ provider, status: "error" }` | 요청 결과. `token`은 카카오면 액세스 토큰(C-1 `/api/auth/kakao`의 `accessToken`), Apple이면 `identityToken`(C-1 `/api/auth/apple`), 네이버면 액세스 토큰(C-1 `/api/auth/naver`의 `accessToken`, 2026-12-12 추가). 앱은 토큰을 저장하지 않는다. 웹은 요청한 `provider`와 같은 결과만 받는다 | 확정 (2026-12-10 사용자 확정) |

## 구현 순서와 의존성
1. API 계약 표 승인 (`확정` 행: C-1, C-2, C-3, C-4)
2. 공통 준비 `T-F01-00`, MSW 구성 `T-F01-98`(MEO-38/PR #25로 대체)
3. BE Task들 ∥ FE Task들(MSW 목)
4. 실서버 연동 확인 `T-F01-99` (BE 완료 후)
5. 소셜 토큰 요청 브리지(2026-12-10 갱신): `T-F03-13`(FE-web, 브리지 응답 목으로 구현) ∥ `T-F03-07`(FE-mobile, 방향 확정으로 시작 가능, 의존성 승인됨) ∥ `T-F03-14`(FE-mobile), 네이버는 `T-F03-15`(FE-web, BE `T-F03-12` 구현됨) → `T-F03-16`(FE-mobile, `T-F03-07` 이후) → 실기기에서 카카오·네이버·iOS Apple 로그인 확인(`T-F01-99`)
6. `T-F04-03`은 질문 해소 후 `/plan-feature auth-onboarding`(갱신)으로 계약을 확정한 뒤 시작

## 테스트 전략
- BE: `MemberService`(아이디 제안·중복), `AuthService`(소셜 토큰 검증은 외부 호출을 목킹) 서비스 단위 테스트
- FE: Vitest + React Testing Library 컴포넌트 테스트로 F-02 AC(마지막 장에서만 `멋토 시작하기`)와 F-03 AC(로그인 성공 시 홈 이동)를 덮고, 핵심 여정은 Playwright E2E로 덮는다. 스토리 `play` 테스트는 쓰지 않는다(`frontend-web.md`)
- 사람이 확인할 AC: 실제 소셜 제공자 연동, 앱 설치 여부 분기, 딥링크(실기기)

## Tasks
| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F01-00 | 웹 공통 준비: API 클라이언트, `{name,message}` 에러 파서, 인증 쿼리 키·엔드포인트 상수, auth Zod 스키마 | FE-web | F-01~F-04 | frontend/apps/web/src/lib/**, frontend/apps/web/src/components/features/auth/constants/**, frontend/apps/web/src/components/features/auth/schemas/** | 계약 C-2 확정 | cd frontend && pnpm lint && pnpm check-types | MEO-44 |
| T-F01-01 | 네이티브 스플래시와 시작 분기(온보딩 또는 홈) | FE-mobile | F-01 | frontend/apps/mobile/** | - (로그인 플래그 방식은 MEO-54에서 확정, 분기 조건은 MEO-45에서 확정) | 수동 확인: 시뮬레이터. cd frontend && pnpm lint && pnpm check-types | MEO-45 |
| T-F01-02 | 웹뷰 첫 로드 실패 시 네이티브 에러 화면과 다시 시도 (문구는 디자이너 확인 전 임시) | FE-mobile | F-01 | frontend/apps/mobile/src/** | T-F01-01 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 비행기 모드로 실행 → 안내 화면 → 다시 시도 → 안내 화면 → 비행기 모드 해제 → 다시 시도 → 웹 화면 | MEO-97 |
| T-F01-98 | MSW 구성: 별도 구현 없음. `msw` 설치와 `NEXT_PUBLIC_API_MOCKING` 구성은 MEO-38(PR #25)에서 한다 | FE-web | - | - | T-F01-00 | MEO-38 머지로 대체. 인증 API 핸들러(`handlers/auth.ts`)는 각 FE Task가 계약 표 기준으로 만든다 | MEO-38 (연결) |
| T-F02-01 | 온보딩 3장 슬라이드(인디케이터, 카피, 마지막 장 `멋토 시작하기`) | FE-web | F-02 AC1 | frontend/apps/web/src/app/onboarding/**, frontend/apps/web/src/components/features/onboarding/**, frontend/apps/web/public/images/onboarding/** | T-F01-00 | cd frontend && pnpm lint && pnpm check-types && pnpm test. AC는 컴포넌트 테스트(`OnboardingCarousel.test.tsx`) | MEO-50 |
| T-F03-01 | `Member` Entity·Repository·마이그레이션 (스키마 승인 필요) | BE | F-03 | backend/src/main/java/com/meotto/api/domain/member/** | 데이터 모델 승인 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-46 |
| T-F03-02 | 소셜 로그인 API(카카오·Apple)와 토큰 발급 | BE | F-03 AC2 | backend/src/main/java/com/meotto/api/domain/auth/**, backend/src/main/java/com/meotto/api/global/security/** | T-F03-01 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-26 (연결, 완료) |
| T-F03-03 | 아이디 랜덤 제안 API(C-2) | BE | F-03 | backend/src/main/java/com/meotto/api/domain/member/** | T-F03-01, 계약 C-2 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-51 |
| T-F03-04 | 가입 프로필 완료 API(C-3) 아이디 유일성 검증 | BE | F-03 | backend/src/main/java/com/meotto/api/domain/member/** | T-F03-01, 계약 C-3 확정 — 구현 완료 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-52 |
| T-F03-05 | 로그인 화면(3개 소셜 버튼)과 로그인 성공 후 홈 이동 | FE-web | F-03 AC2 | frontend/apps/web/src/app/login/**, frontend/apps/web/src/components/features/auth/**, frontend/apps/web/src/lib/bridge/** | T-F01-98 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-54 |
| T-F03-06 | 신규 가입 프로필 설정 화면(이름, 미리 채운 멋토 아이디, 사진 선택·미리보기·업로드), 입력창 오류 표시, 서버 오류 토스트, 가입 완료 회원 접근 가드. 뒤로가기는 로그인 화면으로만 이동(별도 취소 API 없음) | FE-web | F-03 | frontend/apps/web/src/app/signup/**, frontend/apps/web/src/components/features/auth/** | T-F01-98, T-F03-05, 계약 C-3 확정. 사진 선택의 앱 쪽 구현은 `mypage-settings`의 `T-F40-04`(FE-mobile, 소프트)다. 웹은 브리지 계약(확정)대로 구현하고, 앱이 없는 환경에서는 브리지 응답을 목으로 대체한다 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-57 |
| T-F03-07 | 소셜 SDK 연동과 토큰 요청 브리지(보관 없음): 카카오 SDK·iOS Apple 로그인, `REQUEST_SOCIAL_TOKEN` 처리와 `SOCIAL_TOKEN_RESULT` 응답, 진행 중 요청 무시, Android `apple`은 `unavailable`. `app.json` 식별값(`com.meotto`, scheme `meotto`)과 카카오 앱 키 환경 변수 | FE-mobile | F-03 (소셜 로그인 앱 안 동작, Android Apple, 연타) | frontend/apps/mobile/src/**, frontend/apps/mobile/app.json(또는 app.config.ts), frontend/apps/mobile/package.json, frontend/pnpm-lock.yaml | 방향 확정(2026-12-12, main): 네이티브가 각 provider SDK로 로그인해 accessToken을 직접 받아 웹에 전달하는 방식(OAuth code 교환 방식 아님). 라이브러리 선택은 FE-mobile 재량이나, 브리지 메시지 계약(`REQUEST_SOCIAL_TOKEN`·`SOCIAL_TOKEN_RESULT`)은 웹(T-F03-13)이 이미 구현해 고정. 의존성 추가 승인(카카오 SDK, `expo-apple-authentication`), 카카오 네이티브 앱 키 발급·콘솔 등록 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: dev build 실기기에서 카카오(카카오톡 앱 있음/없음)·iOS Apple 로그인 성공·취소, Android Apple 요청 시 `unavailable` (모바일 테스트 도구 미설치, MEO-58) | MEO-47 |
| T-F03-14 | 웹뷰 외부 URL 허용 목록: 같은 출처 밖 URL은 `https:`·`itms-apps:`·`market:`만 시스템으로 넘기고 나머지는 막음 | FE-mobile | F-03 | frontend/apps/mobile/src/components/features/webview/** | - | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 시뮬레이터에서 외부 https 링크는 시스템 브라우저로 열리고 `tel:`·`intent:`·커스텀 스킴은 열리지 않음 (MEO-58) | MEO-47 (연결) |
| T-F03-13 | 로그인 화면 소셜 토큰 요청: `requestSocialToken`을 브리지 요청·결과 구독으로 교체, 결과별 처리(취소 무안내, 실패 문구), 대기 중 버튼 비활성, 앱 밖 안내, Android 웹뷰 Apple 버튼 숨김. `postToNative` 타입에 `REQUEST_SOCIAL_TOKEN` 추가 | FE-web | F-03 (소셜 로그인 앱 안 동작, Android Apple, 앱 밖 안내, 연타) | frontend/apps/web/src/components/features/auth/**, frontend/apps/web/src/lib/bridge/** | 브리지 `REQUEST_SOCIAL_TOKEN`·`SOCIAL_TOKEN_RESULT` 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test (결과 구독 파싱·무시, success→C-1 호출, cancelled·error·unavailable, 대기 중 비활성, 앱 밖 안내, Android UA에서 Apple 숨김) | MEO-47 (연결) |
| T-F03-15 | 로그인 화면 네이버 버튼 활성화: 비활성 해제, 브리지 `provider`에 `naver` 추가, 성공 시 C-1 `/api/auth/naver { accessToken }` 호출, 앱 밖 안내·실패 문구는 카카오와 동일, MSW 핸들러(`INVALID_NAVER_TOKEN` 401 포함) | FE-web | F-03 (네이버 앱 안 동작, 앱 밖 안내) | frontend/apps/web/src/components/features/auth/**, frontend/apps/web/src/lib/bridge/**, frontend/apps/web/src/mocks/handlers/auth.ts | T-F03-13, 브리지 `provider: naver` 확정, 계약 C-1 네이버 확정(BE 구현됨 #156, 웹은 MSW 목으로 구현·검증, 실서버는 `T-F01-99`에서 확인) | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-47 (연결) |
| T-F03-16 | 앱 네이버 SDK 연동: `REQUEST_SOCIAL_TOKEN { provider: "naver" }` 처리, 네이버 앱 키 환경 변수 | FE-mobile | F-03 (네이버 앱 안 동작) | frontend/apps/mobile/src/**, frontend/apps/mobile/app.json(또는 app.config.ts), frontend/apps/mobile/package.json, frontend/pnpm-lock.yaml | T-F03-07, 의존성 추가 승인(네이버 SDK), 네이버 개발자센터 앱 등록·키 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: dev build 실기기에서 네이버 로그인 성공·취소 (MEO-58) | MEO-47 (연결) |
| T-F03-08 | (보류) 앱이 보내는 로그인 상태(`AUTH_STATE`) 수신: 놓침 방지 리스너, Zod 검증, 앱 밖 무시, `useAuthState` 훅(`outside-app`/`pending`/`loggedIn`/`loggedOut`) (상태 사용처는 연결하지 않음) | FE-web | F-03 (AC 없음) | frontend/apps/web/src/lib/bridge/**, frontend/apps/web/src/app/layout.tsx | 보류: 웹 수신값 사용처 없음(2026-12-03). 구현 커밋 `c04e07f`는 `4d071f2`로 되돌림 | cd frontend && pnpm lint && pnpm check-types && pnpm test (파싱·무시·앱 밖 단위 테스트). 수동 확인: iOS·Android 실기기에서 `window`/`document` 수신 위치와 첫 로드 수신 여부 | MEO-96 (사용처 없음으로 종료) |
| T-F03-09 | 웹 API 클라이언트 토큰 재발급(상태코드 401 → C-5 한 번, 원요청 한 번 재시도, 동시 요청은 재발급 공유, C-1·C-5는 제외, C-7은 포함)과 재발급 4xx 실패 시 `AUTH_LOGOUT` 전송(네트워크 오류·5xx는 미전송). 로그아웃 때 쓸 전송 함수 제공. `postToNative` 메시지 타입에 `AUTH_LOGOUT` 추가 | FE-web | F-03 (AC 없음) | frontend/apps/web/src/lib/api/**, frontend/apps/web/src/lib/bridge/**, frontend/apps/web/src/mocks/handlers/auth.ts, frontend/apps/web/src/components/features/auth/constants/** | 계약 C-5, 브리지 `AUTH_LOGOUT` 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test (재발급 성공·4xx 실패·5xx 실패, 동시 401, 제외 경로, 앱 밖 미전송 단위 테스트) | MEO-94 (연결) |
| T-F03-10 | 앱이 같은 출처의 `AUTH_LOGOUT`을 받으면 로그인 플래그 삭제(`flags.ts`에 삭제 함수 추가, `AppWebView` 메시지 처리, 브리지 스키마·상수) | FE-mobile | F-01, F-03 | frontend/apps/mobile/src/lib/storage/**, frontend/apps/mobile/src/components/features/webview/** | 브리지 `AUTH_LOGOUT` 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 시뮬레이터에서 로그아웃 후 앱을 다시 켜면 로그인 화면이 열림, 다른 출처 페이지의 `AUTH_LOGOUT`은 무시됨 (모바일 테스트 도구 미설치, MEO-58) | MEO-94 (연결) |
| T-F03-11 | 재설치 시 Keychain 로그인·온보딩 표시 초기화(문서 폴더 설치 표시 파일 + Keychain 기록 키, 첫 업데이트는 지우지 않음). `expo-file-system` 직접 의존성 추가 | FE-mobile | F-01 | frontend/apps/mobile/src/lib/storage/**, frontend/apps/mobile/package.json, frontend/pnpm-lock.yaml | 의존성 추가 승인 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: iOS 실기기·시뮬레이터에서 로그인 후 앱 삭제·재설치 시 온보딩부터 시작, 앱 업데이트(재설치 아님) 시 로그인 유지 (모바일 테스트 도구 미설치, MEO-58) | MEO-94 (연결) |
| T-F03-12 | 네이버 소셜 로그인 API(C-1), 토큰 검증(`GET https://openapi.naver.com/v1/nid/me`) | BE | F-03 AC2 | backend/src/main/java/com/meotto/api/domain/auth/** | T-F03-01, 계약 C-1 확정 — 구현 완료(#156) | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-32 (완료) |
| T-F04-01 | 공유 링크 해석 API(C-4)와 `ShareLink` Entity | BE | F-04 AC3 | backend/src/main/java/com/meotto/api/domain/sharelink/** | T-F03-01, 계약 C-4 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-53 |
| T-F04-02 | 공유 링크 진입 라우트에서 토마토 보내기(F-24)로 이동 | FE-web | F-04 AC3 | frontend/apps/web/src/app/(public)/**, frontend/apps/web/src/proxy.ts, frontend/apps/web/src/components/features/share-link/**, frontend/apps/web/src/mocks/** | T-F01-98, 링크 경로 형식 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-55 |
| T-F04-03 | 딥링크 수신과 앱 설치 여부 분기(앱 로그인 또는 앱스토어) | FE-mobile | F-04, home F-16 | frontend/apps/mobile/src/** | 링크 경로 형식 확정 / 보류: 앱 설치 감지 방식 | 수동 확인: 실기기. cd frontend && pnpm lint && pnpm check-types | MEO-48 |
| T-F01-99 | 실서버 연동 확인(목 끄고 C-2 및 확정된 계약 확인) | FE-web | F-02~F-04 | - | T-F03-02, T-F03-03, T-F04-01 | 수동 확인: `NEXT_PUBLIC_API_MOCKING` 끄고 로그인·프로필 흐름. 목으로만 본 AC는 "실서버 연동 미검증" | MEO-56 |

AC 연결: F-01 AC14·AC15 → T-F01-01(모바일 테스트 도구 미설치로 사람 확인). F-02 AC1 → T-F02-01. F-03 AC2 → T-F03-02, T-F03-05, T-F03-12(네이버). F-04 AC3 → T-F04-01, T-F04-02. F-03 소셜 로그인 앱 안 동작·Android Apple 숨김·연타 방지 → T-F03-13(웹, 자동) + T-F03-07(앱, 실기기 수동). F-03 앱 밖 안내 → T-F03-13. F-03 네이버 앱 안 동작 → T-F03-15(웹, 자동) + T-F03-16(앱, 실기기 수동). 연결되지 않은 AC 없음. `T-F03-08`~`T-F03-11`은 브리지·세션 보정이라 연결되는 AC가 없다(F-01 시작 분기 정확성에 기여).

## 보류 질문
- `T-F03-07`의 구체적인 네이티브 라이브러리 선택(예: 네이버 로그인 SDK 래퍼 패키지)과 웹↔네이티브 브리지 메시지 스키마 설계는 FE-mobile이 정한다(방향만 위 Task 표에서 확정, 세부 구현은 보류하지 않음 — FE-mobile 재량)
- 프로필을 마치지 않은 회원이 프로필 설정 관련 API(`me`, `handle-suggestion`, `profile-image`, `signup-profile`, `logout`) 외의 API를 부를 때의 처리(BE가 아직 언급하지 않음, 막지 않으면 FE 가드만으로는 우회 가능)
- `AUTH_STATE`를 쓸 곳이 생기면 `T-F03-08`을 재개한다. 그때 iOS·Android에서 `window`와 `document` 중 어디로 오는지 실기기로 확인한다. `WEB_READY` 요청 메시지는 두지 않기로 결정했다
- 웹을 일반 브라우저의 여러 탭에서 쓸 때의 토큰 재발급 경합: 동시 재발급 공유(`T-F03-09`)는 탭 하나 안에서만 동작한다. 탭 A가 재발급해 refresh token이 바뀐 뒤 탭 B가 옛 refresh token으로 재발급하면 4xx를 받아 로그아웃 처리된다. 지금은 앱 웹뷰 하나만 쓰므로 문제가 없고, 웹을 브라우저에서도 로그인해 쓰게 되면 탭 간 공유(예: `BroadcastChannel`, Web Locks)를 검토한다 (PR #138 리뷰)
- 닉네임 길이/허용 문자, 아이디(handle) 규칙(3~30자, 영문(대소문자)/숫자/마침표(`.`)/언더스코어(`_`), 마침표 연속·시작·끝 금지, DB는 `utf8mb4_unicode_ci`로 대소문자 구분 없이 유일성 검사)은 모두 확정됨
- 소셜 계정 통합(카카오·Apple 등으로 가입한 계정을 하나로 합칠지) 여부. 가입 프로필 입력 중 이탈 후 재로그인했을 때의 처리와 뒤로가기 정책, 소셜 로그인 취소 처리(안내 없이 버튼만 다시 켬, `T-F03-13`)는 확정됨 — "결정 사항" 참고
- 앱 설치 감지 방식. 공유 링크 경로 형식과 토큰 무효·만료 처리(만료 없음, 재발급 없음, 탈퇴 시에만 무효)는 확정됨 — "결정 사항" 참고
- 비회원 보내는 사람 이름 설정 여부 (Spec Open Questions 2)
- 소셜 토큰 브리지 후속(2026-12-10 spec-analyst 비차단, 구현을 막지 않음): ① 네이버 앱 로그인은 2026-12-12에 범위에 넣음(`T-F03-15`, `T-F03-16`, 결정 사항 참고) ② 회원탈퇴 시 Apple 토큰 철회(App Store 심사 요건, 하려면 `authorizationCode`를 브리지와 C-1에 추가) ③ 로그아웃·탈퇴 시 카카오 SDK 세션 정리(logout/unlink) ④ BE 보안 보강: 카카오 토큰 app_id 확인(`/v1/user/access_token_info`), Apple nonce 확인 ⑤ 카카오 동의 항목 최소화(회원번호만) ⑥ `frontend-mobile.md`의 "로그인 토큰은 expo-secure-store" 문구가 결정 사항(플래그만 보관)과 어긋남
