# Plan: 마이페이지 · 서비스 설정

- Spec: docs/specs/mypage-settings.md
- F-ID: F-40 ~ F-45
- 상태: approved
- 선행 Plan: `auth-onboarding`(F-03) 하드 / `auth-onboarding`(F-04), `my-board`, `stamp·friend 도메인` 소프트
- Linear 상위 이슈: FE MEO-64, BE MEO-65

## 선행 Plan과 가정
| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| auth-onboarding (F-03) | 하드 | approved, 일부 구현됨 | `Member` Entity와 `member` 테이블(닉네임, 아이디, 사진, 설정 컬럼)이 이미 구현되어 있다(`domain/member/domain/model/Member.java`, `V1__init_member.sql`: nickname, handle, profileImageUrl, notificationEnabled, boardPublic, sentPraiseVisibility 모두 존재). 로그인된 사용자는 `SecurityUtil.getCurrentUserId()`로 얻는다(구현됨). 웹 공통 준비 `T-F01-00`, MSW `T-F01-98`이 있다 |
| auth-onboarding (F-04) | 소프트 | approved, 코드 미구현(`domain/sharelink` 없음) | 공유 링크 해석 계약 `auth-onboarding` C-4를 F-41이 재사용한다(코드가 아직 없어 계약 형태만 참조) |
| my-board (F-30) | 소프트 | 미작성(순서상 이후) | 계정관리 바텀시트는 My 메인 우측 상단 `⋯`에서 열린다. 이 Plan은 시트와 내용만 만든다 |
| stamp·friend 도메인 | 소프트 | 미작성(순서상 이후) | F-43 노출 판정과 F-45 탈퇴 데이터 처리의 **정책**(마스킹 범위, 소프트 삭제)은 확정했지만, 도장·친구 데이터 자체가 아직 없어 해당 Task의 **구현**은 도메인 생성 후로 보류다 |

## 결정 사항
- (MEO-83 구현 중 "보류→확정 전환 없음" 폴백 알림을 검증하기 위해 남긴 테스트용 메모)
- `칭찬 알림` 토글은 `notifications` F-60~F-63 전체 푸시 알림 발송을 제어한다(인앱 배너 F-64는 무관). `mypage-settings.md` AC를 이 기준으로 수정했다.
- 아이디는 가입 후 변경 불가로 확정한다. 프로필 변경 시트에는 아이디 항목을 두지 않는다. (추후 변경 기능이 필요하면 별도 기능으로 개발)
- 아이디(handle)의 길이·허용 문자 제한은 `auth-onboarding` Plan에서 확정된 규칙(3~30자, 영문(대소문자)/숫자/./_, 마침표 연속·시작·끝 금지)을 그대로 따른다.
- 닉네임의 길이·허용 문자 제한을 확정한다: 2~10자, 한글/영문/숫자/공백만 허용(이모지·특수문자 금지). 위반 시 `MemberErrorCode.INVALID_NICKNAME`(400).
- 프로필 사진 업로드(C-3) 백엔드 제한을 확정한다: 최대 10MB, `jpg/png/webp/heic`만 허용(둘 중 하나라도 위반하면 `INVALID_IMAGE` 400). S3 버킷은 퍼블릭 읽기로 구성하고(`FileStorageService`가 반환하는 S3 직접 URL 방식 유지), 업로드는 로그인한 회원만 가능하다(`/api/members/me/profile-image`는 `SecurityConfig`에 `authenticated()` 명시). 이미지 비율 제한은 BE에 없으며 두지 않는다.
- 회원탈퇴(C-8) 시 데이터 처리를 **소프트 삭제**로 확정한다. `Member`는 기존 `BaseEntity.softDelete()` 패턴을 그대로 쓴다(삭제성 DML 아님, `deleted_at` UPDATE). 보낸/받은 도장 데이터도 같은 방식(소프트 삭제)으로 처리하기로 정책은 확정했지만, `stamp` 도메인 자체가 아직 없어 그 부분 구현은 도메인 생성 후로 보류한다.
- `보낸 칭찬 공개`(F-43)의 적용 범위를 Spec 문구 그대로 확정한다: 설정은 **"상대(받는 사람)의 친구들"에게만** 적용된다. 받는 사람 본인, 받는 사람과 친구가 아닌 회원, 비회원(공유 링크)에게는 이 설정과 무관하게 **항상 전체 공개**다.
- 칭찬판 공유 링크(C-6)의 경로 형식을 확정한다: `https://meotto.io.kr/s/{token}`. `auth-onboarding` C-4(`GET /api/share-links/{token}`)와 같은 토큰을 재사용한다. 토큰 무효·만료 처리도 확정됨(만료 없음, 재발급 없음, 회원 탈퇴 시에만 무효) — `auth-onboarding` Plan "결정 사항" 참고.
- 칭찬판 공유의 카카오톡 공유는 카카오 JS SDK 2.8.5의 `Kakao.Share.sendScrap({ requestUrl })`로 한다. 카드는 공유 링크 페이지의 OG로 만들어지므로 별도 문구가 필요 없다. 키는 `NEXT_PUBLIC_KAKAO_JS_KEY`이고, SDK를 쓸 수 없으면 더보기와 같은 동작(기기 공유 창, 없으면 링크 복사)으로 대신한다. 앱 웹뷰는 카카오 하이브리드 앱 가이드대로 Android `intent://`를 앱이 해석해 연다(`T-F41-03`, 2026-12-12 결정).
- 프로필 사진 선택은 네이티브 사진 선택(앨범)으로 확정한다(카메라 촬영은 Figma에 없음). 가입 프로필 설정 화면(`auth-onboarding` T-F03-06)과 프로필 변경 시트가 같은 브리지(`T-F40-04`)를 쓴다. 브리지 계약은 `auth-onboarding`의 "웹뷰 브리지 메시지 계약" 표로 확정했다(앱은 사진만 고르고 업로드는 웹이 한다). 권한 거부, 선택 실패 안내 문구도 `auth-onboarding`의 오류 문구를 그대로 쓴다.
- 프로필 변경 시트 구현 결정(MEO-74, 2026-12-08):
  - 웹의 사진 선택 코드(브리지 요청·응답 처리 훅, base64→파일 변환, C-3 업로드)는 가입 프로필 설정 화면과 프로필 변경 시트가 함께 쓰도록 `frontend/apps/web/src/lib/profileImage/`에 둔다. feature끼리 직접 import하지 않는 규칙 때문에 `features/auth`에서 옮겼다.
  - 내 프로필 영역은 Spec대로 이름 + `@아이디` 두 줄(Figma 11/02는 한 줄). 사진이 없으면 회색 원 + 흰 토마토 실루엣 기본 이미지(공용 `Avatar`의 `fallback="tomato"`, 가입 화면은 기본값 `person` 유지).
  - 프로필 변경 시트는 `AccountSheet`를 제목(`프로필 변경`)과 뒤로가기 옵션으로 재사용한다. 뒤로가기가 있으면 X 버튼은 숨긴다(Figma 11/02).
  - `저장`은 C-2에 바뀐 필드만 보낸다. 바뀐 값이 없거나 이름 규칙 위반, 사진 업로드 중, 저장 중이면 비활성. 성공 시 내 정보 캐시(`memberQueryKeys.me()`, MEO-132에서 통합)를 갱신하고 시트를 닫는다. 오류 문구는 가입 프로필 설정 화면과 같다.
  - MSW의 회원 상태는 `src/mocks/data/memberState.ts` 하나로 둔다. `GET /api/members/me`(`mocks/handlers/account.ts`)가 이 상태를 돌려주고, 가입 완료, C-2, C-4, C-5 성공이 이 상태를 바꾼다. 테스트는 매번 초기화한다(`resetAccountMockState`도 같은 상태를 초기화).
  - 시트 전체 조립(계정관리 시트에 섹션 배치, My `⋯` 연결)은 MEO-114에서 한다. 이 작업은 Storybook으로만 붙여 확인한다.
- 계정관리 시트 조립 결정(MEO-114, 2026-12-12):
  - 섹션 순서는 Figma 11/02 계정관리 시트대로 내 프로필, 칭찬판 공유, 서비스 설정, 로그아웃, 회원탈퇴. My `⋯` 버튼 연결은 my-board Plan 범위라 이 Task에서 하지 않는다.
  - 겹친 시트의 `Escape`: 공용 `useModalBehavior`가 맨 위 모달만 키를 처리한다. 프로필 변경 시트의 `Escape`와 바깥 누르기는 뒤로가기로 처리해 계정관리 시트로 돌아간다(Spec F-40에 반영). 이유: 프로필 변경 시트에는 X 없이 뒤로가기만 있어서(Figma 11/02) 보이는 버튼과 키 동작을 맞춘다.
  - `회원탈퇴` 버튼은 Figma 11/02대로 `로그아웃`과 같은 회색 둥근 버튼에 빨간 글씨로 한다(Spec F-45 "빨간 글씨 버튼"과 충돌 없음).
  - 탈퇴 완료 팝업은 계정관리 시트가 닫혀도 `확인`을 누를 때까지 유지한다.
  - 탈퇴가 성공하면 계정관리 시트를 바로 숨기고 완료 팝업만 남긴다(2026-12-22, PR #195 리뷰 반영). 이유: 탈퇴하면 캐시를 비우는데, 시트 안 섹션이 남아 있으면 토스트가 사라지는 등 내부 상태가 바뀔 때 다시 그려지며 탈퇴한 계정으로 내 정보와 공유 링크를 다시 요청한다(실서버에서는 401로 로그인 화면으로 이동해 완료 팝업이 사라짐). 그래서 Figma 11/02 완료 팝업 화면처럼 뒤에 시트를 보여 주지 않는다.
  - 로그아웃 성공 처리(앱에 `AUTH_LOGOUT` 전송, 로그인 화면 이동)는 버튼 컴포넌트가 아니라 로그아웃 mutation 정의에 둔다. 요청 중에 시트를 닫아도 성공 처리가 실행되게 하기 위해서다(2026-12-22, PR #195 리뷰 반영).
- 보호 화면(로그인한 회원만 보는 화면)은 `frontend/apps/web/src/app/(protected)/` 아래에 둔다. 이 그룹의 layout이 `AuthGuard`로 내 정보(C-1 `GET /api/members/me`)를 확인하고, 확인되기 전에는 화면을 그리지 않는다. `profileCompleted=false`이면 프로필 설정 화면(`/signup`)으로 보낸다(`auth-onboarding` "가입 완료 판단" 규칙의 쿠키로만 켜진 경우). 세션이 끝났으면(재발급까지 실패한 401) 전역 처리가 앱에 `AUTH_LOGOUT`을 보내고 로그인 화면으로 이동한다. 로그인 쿠키가 API 도메인에만 있어 Next `proxy.ts`에서는 로그인 여부를 알 수 없기 때문이다. `/login`, `/signup`, `/onboarding`, 공유 링크(`/s/{token}`)는 그룹 밖에 둔다. (T-F44-02, 2026-12-08)
- 회원탈퇴(C-8) 요청이 실패하면 확인 팝업을 닫고 에러 토스트("잠시 후 다시 시도해 주세요.")를 띄운다. 세션이 끝난 401(재발급까지 실패)은 보호 화면 전역 처리(T-F44-02)를 따라 `AUTH_LOGOUT` 전송 후 로그인 화면으로 이동한다(2026-12-09 결정. 2026-12-08의 "401도 토스트만" 결정은 전역 처리가 생기기 전이라 대체).
- 서버의 `notificationEnabled`·`boardPublic`이 `null`(가입 직후, DB 기본값 없음)이면 FE는 두 토글을 On으로 표시한다(2026-12-01 결정, MEO-77). 이유: `board_public` 기본 On(이 Plan "데이터 모델 변경")과 맞고, Figma 서비스 설정 화면(11/02 섹션)도 두 토글이 On이다. `notification_enabled` 서버 기본값은 여전히 `notifications` 보류이며, 정해지면 이 표시 규칙도 다시 맞춘다.
- 설정 변경(C-4, C-5)은 낙관적 업데이트로 한다: 즉시 화면 반영 → PATCH, 실패하면 이전 값으로 되돌리고 오류 토스트(`ui/Toast`) 표시(2026-12-08 리뷰 반영). 설정 저장이 진행 중이면 내 정보(C-1)를 자동으로 다시 불러오지 않는다. 요청 중에는 같은 항목을 다시 누를 수 없다(2026-12-01 결정, MEO-77).
- 내 정보(C-1) 캐시는 웹에서 하나로 둔다(2026-12-12, MEO-132). 쿼리 키(`memberQueryKeys.me()`), 응답 스키마, 조회 훅(`useMeQuery`)은 `frontend/apps/web/src/lib/member/`에 두고 `AuthGuard`, 가입 프로필 설정 화면, 계정관리 시트가 함께 쓴다. 이유: auth와 account가 다른 키로 캐시해 프로필 저장 후 한쪽만 갱신됐고, feature끼리 직접 import할 수 없어 공용 위치가 필요하다. 응답 스키마는 `notificationEnabled`, `boardPublic`을 nullable로 받는다(가입 직후 null 응답을 auth 쪽이 거부하던 문제 해결, MEO-133). 같은 키에 옵션이 다른 구독자가 붙으면 먼저 요청을 시작한 쪽 옵션이 쓰이므로, 옵션은 훅 안에 고정한다: 실패 시 자동 재시도 없음(화면의 `다시 시도`로 다시 불러옴), 설정 저장 중 자동 재조회 금지.
- 화면 라벨은 `닉네임`이 아니라 `이름`이다(서버 필드는 `nickname`). `@아이디` 표기는 계정관리 시트의 내 정보처럼 아이디를 보여주는 곳에만 붙인다.

## 기술 설계
- 프로필·설정은 `Member` 한 Entity의 컬럼이다. 설정 변경은 `PATCH`로 일부 필드만 보낸다.
- 아이디는 **가입 후 변경 불가**로 확정되어, 프로필 변경 시트에서 아이디 항목을 두지 않는다(Spec의 시트 구성과 같다).
- `보낸 칭찬 공개`(F-43) 설정 저장과 적용 범위(상대의 친구들에게만 적용, 비회원·본인·비친구 회원에게는 미적용) 모두 확정됐다. 마스킹 판정 로직(`T-F43-02`) 중 **F-42(`boardPublic`) 부분만** `home` Plan이 가져가 `T-F16-01`(비회원 홈, C-4)에서 구현했다(2026-12-12 확정, 2026-12-16 범위 정정 — F-43은 비회원에게 적용되지 않아 home이 구현하지 않음, `docs/plans/home.md` "결정 사항" 참고). **F-43(친구 뷰) 마스킹은 여전히 미배정**이다 — `friends` F-53(친구 칭찬판)이나 my-board F-34(도장 상세)가 "타인이 보는 내용"을 구현할 때 같이 다뤄야 한다.
- 프로필 사진 업로드는 기존 `FileStorageService`(S3)를 쓰고, 백엔드 용량·포맷 제한은 확정됐다("결정 사항" 참고). 네이티브 사진 선택(앨범)으로 확정했고, 브리지 계약도 확정했다(`auth-onboarding` 브리지 표).
- 로그아웃 시 푸시 토큰 해제는 로그아웃 API보다 먼저 `notifications`의 C-2를 호출한다. 회원탈퇴 시에는 서버가 직접 비우므로 웹은 C-2를 부르지 않는다(2027-01-01 결정, MEO-180. 순서와 실패 처리는 `notifications` Plan "결정 사항" 참고).

## 프론트엔드 범위
- web: 계정관리 바텀시트, 프로필 변경 시트, 칭찬판 공유(QR·링크 복사·SNS), 서비스 설정(토글 2, 세그먼트 1), 로그아웃, 회원탈퇴 팝업 2종
- mobile: 사진 선택(네이티브 앨범) 권한과 브리지(가입 화면과 공유), 공유 시트 브리지(필요 시, 보류)

## 백엔드 범위
- 도메인/패키지: `domain/member`(프로필·설정), `domain/sharelink`(링크 발급), `domain/auth`(로그아웃)

## 데이터 모델 변경 (승인 필요)
| 대상 | 변경 | 비고 |
|---|---|---|
| `member` | `auth-onboarding`에서 만든 컬럼을 사용 (추가 컬럼 없음) | 설정 기본값: `board_public` 기본 On, `sent_praise_visibility` 기본 ALL(Spec F-43), `notification_enabled` 기본값은 `notifications` 보류 |
| 탈퇴 시 도장·친구 처리 | 소프트 삭제로 확정 | `BaseEntity.softDelete()` 패턴(UPDATE), 하드 삭제 아님. `stamp` 도메인 생성 후 적용 |

## API 계약
| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | GET | /api/members/me | 필요 | - | 200 `{ id, nickname, handle, profileImageUrl, notificationEnabled, boardPublic, sentPraiseVisibility, profileCompleted }` | - | F-40, F-42, F-43 | 확정 (`profileCompleted`는 `handle != null` — `auth-onboarding`의 가입 이탈·재로그인 처리와 연동, 2026-11-26 추가) |
| C-2 | PATCH | /api/members/me/profile | 필요 | `{ nickname?, profileImageUrl? }` (둘 다 선택, 보낸 필드만 변경) | 204 | `INVALID_NICKNAME`(400): 2~10자 한글/영문/숫자/공백 외 | F-40 | 확정 |
| C-3 | POST | /api/members/me/profile-image | 필요 | `multipart/form-data`, part명 `file`. 최대 10MB, `jpg/png/webp/heic`만 허용 | 201 `{ imageUrl }` | `INVALID_IMAGE`(400): 빈 파일/용량 초과/허용 외 포맷 | F-40 | 확정 |
| C-4 | PATCH | /api/members/me/settings | 필요 | `{ notificationEnabled?, boardPublic? }` | 204 | - | F-42 | 확정 |
| C-5 | PATCH | /api/members/me/settings/sent-praise-visibility | 필요 | `{ visibility: ALL \| NAME_ONLY \| PRIVATE }` | 204 | `INVALID_VISIBILITY`(400) | F-43 | 확정 |
| C-6 | GET | /api/members/me/share-link | 필요 | - | 200 `{ url }` (예: `https://meotto.io.kr/s/{token}`. QR은 FE가 `url`로 생성) | - | F-41 | 확정 (`auth-onboarding` C-4와 같은 토큰 사용) |
| C-7 | POST | /api/auth/logout | 필요 | - | 204 | - | F-44 | 확정 (이미 구현됨: `domain/auth` `AuthController.logout()`/`AuthService.logout()` — refresh token 삭제 + 쿠키 삭제) |
| C-8 | DELETE | /api/members/me | 필요 | - | 204 | - | F-45 | 확정: `Member` 소프트 삭제. 보낸/받은 도장 데이터 소프트 삭제는 `stamp` 도메인 생성 후 적용 |

- 공통: 응답 상태코드와 오류 형식은 backend/CLAUDE.md의 "API 응답 표준"을 따른다 (`{ name, message }`).
- 새 필드와 경로는 Spec에 없는 설계(제안)이므로 승인 대상이다. 보류 행은 승인 대상이 아니다.

## 구현 순서와 의존성
1. API 계약 표 승인 (`확정` 행: C-1, C-4, C-5, C-6, C-7, C-8)
2. 공통 준비 `T-F40-00`
3. BE Task들 ∥ FE Task들(MSW 목)
4. 실서버 연동 확인 `T-F40-99`
5. 보류 Task는 질문 해소 후 `/plan-feature mypage-settings`(갱신)로 계약을 확정한 뒤 시작

## 테스트 전략
- BE: `MemberProfileService`, `MemberSettingsService` 단위 테스트. F-42·F-43 우선순위 조합(F-42 Off가 F-43보다 우선)은 마스킹 서비스(`T-F43-02`)에서 조합 테스트로 덮는다
- FE: 컴포넌트·훅·목 핸들러는 Vitest + React Testing Library(MSW 목)로 덮는다(스토리 play 테스트는 쓰지 않는다). 탈퇴 팝업 흐름은 `WithdrawFlow.test.tsx`로 덮었고, 세그먼트 단일 선택도 같은 방식으로 덮는다. 프로필 변경 시트는 이름 규칙, 바뀐 필드만 전송, 사진 브리지 응답(목 메시지)→업로드→미리보기, 권한 거부, 선택 실패, 업로드 실패 토스트를 테스트한다. 핵심 여정 E2E(Playwright)는 아직 없다
- 사람이 확인할 AC: 프로필 사진 업로드, 공유 시트·클립보드

## Tasks
| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F40-00 | 웹 공통 준비: member·settings 쿼리 키·엔드포인트 상수, Zod 스키마, 계정관리 바텀시트 틀 | FE-web | F-40~F-45 | frontend/apps/web/src/components/features/account/** | T-F01-00, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types | MEO-66 |
| T-F40-01 | 내 정보 조회 API(C-1) | BE | F-40 | backend/src/main/java/com/meotto/api/domain/member/** | T-F03-01(auth-onboarding), 계약 C-1 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-67 |
| T-F40-02 | 프로필 변경 API(C-2)와 사진 업로드(C-3) | BE | F-40 AC4 | backend/src/main/java/com/meotto/api/domain/member/**, backend/src/main/java/com/meotto/api/global/infrastructure/file/** | T-F40-01, 계약 C-2·C-3 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-73 |
| T-F40-03 | 내 프로필 영역과 프로필 변경 시트 | FE-web | F-40 AC4 | frontend/apps/web/src/components/features/account/**, frontend/apps/web/src/lib/profileImage/**(가입 화면과 공유), frontend/apps/web/src/components/ui/Avatar/**, frontend/apps/web/src/mocks/** | T-F40-00, T-F01-98, 계약 C-2·C-3 확정 / 사진 선택 브리지 계약 확정(앱 쪽 구현은 `T-F40-04`, 그 전에는 브리지 응답을 목으로 대체) | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-74 |
| T-F40-04 | 사진 선택 권한·브리지(네이티브 앨범, 가입 프로필 설정 화면과 프로필 변경 시트가 공유) | FE-mobile | F-40, auth-onboarding F-03 | frontend/apps/mobile/src/** | 브리지 계약 확정(`auth-onboarding` 브리지 표) | 수동 확인: 실기기 | MEO-68 |
| T-F41-01 | 공유 링크 발급 API(C-6) | BE | F-41 | backend/src/main/java/com/meotto/api/domain/sharelink/** | T-F04-01(auth-onboarding), 계약 C-6 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-69 |
| T-F41-02 | 칭찬판 공유 영역(QR, 링크 복사, SNS 아이콘) | FE-web | F-41 | frontend/apps/web/src/components/features/account/share/** | T-F40-00, T-F01-98, 계약 C-6 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test. 수동 확인: Expo Go(iOS) | MEO-75 |
| T-F41-03 | 카카오톡 공유 웹뷰 처리(Android `intent://` 해석, iOS `kakaolink://` 외부 열기) | FE-mobile | F-41 | frontend/apps/mobile/src/components/features/webview/** | T-F41-02 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 실기기(Android 미검증) | MEO-75 |
| T-F42-01 | 설정 저장 API(C-4) | BE | F-42 AC1 | backend/src/main/java/com/meotto/api/domain/member/** | T-F40-01, 계약 C-4 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-76 |
| T-F42-02 | 서비스 설정 화면: `칭찬 알림`, `내 칭찬판 공개` 토글 | FE-web | F-42 | frontend/apps/web/src/components/features/account/settings/** | T-F40-00, T-F01-98, 계약 C-4 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-77 |
| T-F43-01 | `보낸 칭찬 공개` 저장 API(C-5) | BE | F-43 AC3 | backend/src/main/java/com/meotto/api/domain/member/** | T-F40-01, 계약 C-5 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-78 |
| T-F43-02 | 이름표·내용 마스킹 서비스 — F-42(`boardPublic`) 부분은 `home` Plan의 `T-F16-01`(비회원 홈, C-4)이 구현함(2026-12-16 정정). **F-43(친구 뷰) 마스킹은 아직 미배정** — `friends` F-53 또는 my-board F-34가 "타인이 보는 내용"을 채울 때(현재 둘 다 최소 shell/본인 전용) 함께 정해야 한다 | BE | F-42 AC2, F-43 AC4~5 | - | F-42분: `docs/plans/home.md` T-F16-01(구현). F-43분: 미배정, `friends`/`my-board` Plan이 F-53/F-34 상세 구현 시 새 Task로 만들 것 | F-42분 해당 없음(대체됨) / F-43분 미착수 | MEO-70(F-43분은 그대로 열어두고, F-42분만 해결됐다고 코멘트 남길 것) |
| T-F43-03 | `보낸 칭찬 공개` 세그먼트(전체/이름만/비공개) | FE-web | F-43 AC3 | frontend/apps/web/src/components/features/account/settings/** | T-F42-02, 계약 C-5 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-81 |
| T-F44-01 | 로그아웃 API(C-7) — 이미 구현됨, 추가 BE 작업 없음 | BE | F-44 | backend/src/main/java/com/meotto/api/domain/auth/** | 구현됨 (auth-onboarding 작업에서 처리) | 확인됨: `AuthController.logout()`, `AuthService.logout()` | MEO-71 |
| T-F44-02 | 로그아웃 동작과 보호 경로 접근 차단. 로그아웃 성공 시 앱에 `AUTH_LOGOUT` 전송(`auth-onboarding` `T-F03-09`의 `notifyNativeLogout()`). API(C-7 포함)가 재발급까지 실패한 401(`SessionEndedError`)로 끝나면 이미 로그아웃된 것으로 보고 `notifyNativeLogout()`을 호출한 뒤 로그인 화면으로 이동한다. 소셜 로그인처럼 재발급 대상이 아닌 경로의 401은 세션 종료가 아니므로(`ApiError`로 남음) 전송·이동하지 않는다(재발급 4xx 실패면 `T-F03-09`가 이미 한 번 보냈지만, 앱은 같은 표시를 한 번 더 지울 뿐이라 중복 전송은 문제없다. 재발급 성공 후 재시도가 다시 401인 경우도 같다). 재발급이 네트워크 오류·5xx로 실패하면 세션을 유지하고 `AUTH_LOGOUT`을 보내지 않으며 이동하지 않는다 | FE-web | F-44 AC | frontend/apps/web/src/components/features/account/**, frontend/apps/web/src/lib/** (`lib/api`, `lib/bridge`는 `T-F03-09`가 먼저 고침), frontend/apps/web/src/app/providers.tsx (전역 401 처리. 쿠키가 API 도메인 전용이라 `proxy.ts`로는 로그인 여부를 알 수 없어 클라이언트에서 막는다), frontend/apps/web/src/app/(protected)/** (보호 화면 가드 layout, `/` 이동), frontend/apps/web/src/components/features/auth/components/{AuthGuard,LoadErrorScreen}/**, frontend/apps/web/src/components/features/auth/components/SignupProfileScreen.tsx (401 처리를 전역으로 넘기고 오류 화면 공유), frontend/apps/web/src/mocks/handlers/account.ts | T-F40-00, 계약 C-7 확정, `T-F03-09` | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-79 |
| T-F45-01 | 회원탈퇴 API(C-8)와 데이터 처리 | BE | F-45 | backend/src/main/java/com/meotto/api/domain/member/** | 계약 C-8 확정(소프트 삭제, 승인 완료). 보낸/받은 도장 처리는 선행 Plan의 stamp 도메인 미구현이라 보류 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-72 |
| T-F45-02 | 회원탈퇴 확인·완료 팝업 흐름. 탈퇴 성공 시 앱에 `AUTH_LOGOUT` 전송(`auth-onboarding` `T-F03-09`의 `notifyNativeLogout()`) | FE-web | F-45 AC | frontend/apps/web/src/components/features/account/withdraw/** | T-F40-00, T-F01-98, `T-F03-09` | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 팝업 흐름. 탈퇴 API 연결은 T-F45-01 이후 | MEO-80 |
| T-F40-05 | 계정관리 시트 내용 조립(프로필·공유·설정·로그아웃·탈퇴) | FE-web | F-40~F-45 | frontend/apps/web/src/components/features/account/** | T-F40-03, T-F41-02, T-F42-02, T-F43-03, T-F44-02, T-F45-02 | cd frontend && pnpm lint && pnpm check-types && pnpm test. 수동 확인: 시트에서 각 섹션 동작, 탈퇴 완료 팝업이 시트 닫힘과 무관하게 유지 | MEO-114 |
| T-F40-99 | 실서버 연동 확인 | FE-web | F-40~F-45 | - | T-F40-01, T-F42-01, T-F43-01 | 수동 확인: 목을 끄고 프로필 조회·설정 변경. 목으로만 본 AC는 "실서버 연동 미검증" | MEO-82 |

AC 연결: 알림 토글 AC → T-F42-01, T-F42-02. `내 칭찬판 공개` 적용 AC → T-F43-02(보류). `보낸 칭찬 공개` 세그먼트 AC → T-F43-01, T-F43-03. F-42·F-43 우선순위 AC → T-F43-02. 프로필 저장 AC → T-F40-02, T-F40-03. 아이디 중복 AC → `auth-onboarding` T-F03-04. 닉네임 변경 AC → T-F40-02. 탈퇴 AC → T-F45-01, T-F45-02. 로그아웃 AC → T-F44-01, T-F44-02. 연결되지 않은 AC 없음. F-41에는 AC가 없다(제안: 링크 복사 값 = 공유 링크, QR 값 = 같은 링크).

## 보류 질문
- `내 칭찬판 공개` Off일 때 제한 화면의 노출 범위 (`friends`와 공유)

확정됨(참고): 탈퇴 시 데이터 처리(소프트 삭제), `보낸 칭찬 공개` 적용 범위(상대의 친구들에게만 적용), 공유 링크 경로 형식과 토큰 무효·만료 처리(`https://meotto.io.kr/s/{token}`, 만료 없음, 재발급 없음, 탈퇴 시에만 무효), 닉네임 길이/허용 문자, 아이디(handle) 규칙, 프로필 사진 업로드 백엔드 제한(C-2·C-3) — "결정 사항" 참고
