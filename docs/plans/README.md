# Plan 인덱스

Spec(`docs/specs/`)마다 하나의 Plan이 있다. 설계, API 계약, Tasks는 각 Plan 파일이 기준이다. 규칙은 `.claude/rules/specs.md`.

| Plan | 상태 | 선행 Plan (하드 / 소프트) | Linear 상위 이슈 |
|---|---|---|---|
| [auth-onboarding](auth-onboarding.md) F-01~F-04 | approved | 없음 / send-stamp(F-24), home | FE MEO-43, BE MEO-26 |
| [mypage-settings](mypage-settings.md) F-40~F-45 | approved | auth-onboarding(F-03) / auth-onboarding(F-04), my-board, stamp·friend 도메인 | FE MEO-64, BE MEO-65 |
| [friends](friends.md) F-50~F-54 | approved | auth-onboarding(F-03) / mypage-settings(F-42, F-43), my-board(stamp, 범위 축소로 회피), send-stamp(가정으로 진행) | FE MEO-98, BE MEO-99 |
| [my-board](my-board.md) F-30~F-35 | draft | friends(friendship) / mypage-settings(진입점), send-stamp(가정으로 진행), home(가정으로 진행), notifications(범위 축소로 회피) | 미연동 |
| [send-stamp](send-stamp.md) F-20~F-24 | approved | friends(F-50, F-52), auth-onboarding(F-04, ShareLink) / home(가정으로 진행), notifications(가정으로 진행), mypage-settings | FE MEO-118, BE MEO-119 |
| [home](home.md) F-10~F-14, F-16 | approved | send-stamp(Stamp Entity), mypage-settings(F-42 필드), friends(F-53), auth-onboarding(F-03/F-04) / my-board(F-30, 소프트), auth-onboarding(T-F04-03, 가정으로 진행) | FE MEO-140, BE MEO-141 |
| [notifications](notifications.md) F-60~F-64 (F-61 제외) | draft | send-stamp(F-22, F-24), home(F-10·F-13, `GET /api/home`), mypage-settings(`notificationEnabled`), my-board(F-30 배너 슬롯, PR #232에서 구현 기준으로 갱신 중·아직 미구현) / auth-onboarding(브리지 패턴) | 미연동 |

`design-system`은 구현 대상이 아닌 참조 문서라 Plan이 없다.

## 권장 구현 순서

auth-onboarding → mypage-settings → friends(단, F-52·F-53의 토마토 수·보드 내용은 my-board/stamp 이후) → send-stamp(단, home·notifications과의 연동은 가정 — 두 Plan이 생기면 `T-F23-02`·`T-F23-03`에서 재검증) → home(단, auth-onboarding의 앱 설치 감지는 여전히 가정 — 풀리면 `T-F16-02`에서 재검증) → my-board(단, send-stamp·home 모두 확정됨 — `T-F30-03`에서 가정 재검증, PR #232에서 갱신 중) → notifications(2026-12-24 작성, BE 대부분은 바로 시작 가능하나 F-64 Task만 my-board FE 구현 이후로 대기) → (이후 Plan은 `/plan-feature` 실행 시점에 정한다)

- 서로 얽힌 부분은 선행 Plan의 가정으로 적었고, 선행 Plan이 구현되면 가정 재검증은 `/implement-feature` 시점에 확인한다.
- MSW 구성은 저장소에서 한 번만 두며 `auth-onboarding`의 `T-F01-98`이다. 다른 Plan의 FE-web Task는 이 Task를 선행으로 둔다.

## 보류 항목 요약

Plan 승인 전에 정하면 보류 Task가 풀린다. 상세는 각 Plan의 "보류 질문".

| 영역 | 질문 | 막는 Plan / Task |
|---|---|---|
| 인증 | 없음. 소셜 토큰 요청 브리지 계약과 앱 밖 안내 문구("멋토 앱에서 로그인해 주세요.")는 확정(2026-12-10: 카카오 네이티브 SDK, iOS만 Apple, 브라우저 미지원, `REQUEST_SOCIAL_TOKEN`/`SOCIAL_TOKEN_RESULT`) | auth-onboarding T-F03-13 |
| 인증 | 미완료 회원의 다른 API 접근 제한(BE 확인), 소셜 계정 통합 (닉네임 2~10자, 아이디(handle) 3~30자·변경 불가, 사진 10MB·`jpg/png/webp/heic`은 확정) | auth-onboarding T-F03-04, T-F03-06, mypage-settings T-F40-03~04 |
| 공유 링크 | 형식, 무효·만료, 앱 설치 감지, 비회원 남용 방지·이름 | auth-onboarding T-F04-01~03, mypage-settings T-F41-01~02 |
| 공개 정책 | `보낸 칭찬 공개` 보는 사람별 적용·숨기는 범위, 제한 화면 노출, 본인 열람 | mypage-settings T-F43-02 |
| 탈퇴 | 탈퇴 시 도장 처리 | mypage-settings T-F45-01 |
| 친구 | F-52 토마토 수 배지, F-53 전체 칭찬판 내용(상자·많이 받은 칭찬·기록·배지) — `my-board` Plan 작성됨(draft), 구현은 `send-stamp`/`home` Plan·구현 이후 | friends (이 Plan에는 Task 없음, my-board Plan에서 이어감) |
| 내 칭찬판 | 상세 카드(F-34)를 닫는 방법(다른 도장 탭/같은 도장 재탭/바깥 영역 탭) | my-board (차단 아님, FE 기본값으로 구현) |
| 알림 | F-63 발송 시각을 사용자가 선택할 수 있게 할지(현재 저녁 8시 고정으로 구현) | notifications T-F63-01 (차단 아님) |
| 알림 | F-63이 광고성 정보에 해당해 별도 수신·야간 발송 동의가 필요한지(출시 전 법무 확인) | notifications (차단 아님, 출시 전 확인 필요) |
