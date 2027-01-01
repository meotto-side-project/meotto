# Plan: 알림

- Spec: docs/specs/notifications.md
- F-ID: F-60 ~ F-64 (F-61 찌르기는 Spec "범위 밖"이라 이 Plan에 Task 없음, 다음 MVP)
- 상태: approved (2026-12-29 팀원 승인, PR #233)
- 선행 Plan: `send-stamp`(F-22 발송 시점, F-24 비회원 발신) 하드, 구현됨 / `home`(F-10·F-13 탭 시 이동, `GET /api/home/new-letters`) 하드, 구현됨 / `mypage-settings`(`notificationEnabled` 필드) 하드, 구현됨 / `my-board`(F-30 배너 빈 슬롯) 하드(approved, FE 구현은 아직 — 아래 참고) / `auth-onboarding`(웹뷰 브리지 패턴) 소프트
- 선행 인프라(Plan 아님, Linear 이슈): **MEO-30 `Firebase, 인프라 설정`** 하드, 미완료(2026-11-02부터 In Progress, 담당자 양래은, 설명·진행 기록 없음) — 아래 참고
- Linear 상위 이슈: FE MEO-172, BE MEO-173

## 선행 Plan과 가정

| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| send-stamp (F-22, F-24) | 하드 | approved, 구현됨 | `StampService.send()`가 호출하는 `notifyReceiver(StampEntity)`가 지금 빈 스텁(`Objects.requireNonNull`만 있음, `StampService.java:113-115`)임을 확인했다. 이 Plan(T-F60-01)이 그 자리를 채워 `NotificationService.notifyNewStamp(...)`를 호출하게 한다. `senderType == GUEST`(F-24)면 알림 문구의 표시명을 고정 문구 `누군가`로 쓴다(Spec AC, home/my-board의 "이름표 null"과는 별개 규칙 — 이미 `send-stamp.md:25`에 명확히 구분돼 있다) |
| home (F-10, F-13, `GET /api/home`, `GET /api/home/new-letters`) | 하드 | approved, 구현됨 | F-60·F-62·F-63 탭 시 이동 목적지. F-64 배너 노출·재노출 판정은 새 API를 만들지 않고 이미 구현된 `GET /api/home/new-letters`(안 읽은 편지 목록, `id` 포함)를 그대로 재사용한다(2026-12-27 정정 — 처음엔 `GET /api/home`의 `newLetterCount`만 쓰려 했으나 재노출 판정에 `id`가 필요해 바꿈. "결정 사항" 참고) |
| mypage-settings (`notificationEnabled`) | 하드 | approved, 구현됨 | `Member.notificationEnabled`(`PATCH /api/members/me/settings`로 이미 읽기/쓰기 구현됨)가 `false`면 F-60~F-63 푸시를 보내지 않는다(F-64 인앱 배너는 무관, Spec AC). `notification_enabled` 서버 기본값이 `notifications` Plan의 보류였는데(`mypage-settings.md:45`), 이 Plan은 **컬럼 기본값을 바꾸지 않고 기존 FE 처리(서버 응답이 `null`이면 On으로 표시)를 그대로 쓰기로 확정**한다 — 새 마이그레이션 불필요 |
| my-board (F-30 배너 빈 슬롯) | 하드 | approved(PR #232 머지됨), **FE 구현은 아직** | `my-board.md`가 F-30 메인 화면에 알림 배너 자리를 빈 슬롯으로 비워뒀다(Spec 제목은 "내 칭찬판"이라 my-board 화면이 맞다, home.md가 아니다). Plan은 승인·머지됐지만 F-30 화면 자체(`T-F30-02`, Linear MEO-162)는 아직 구현 전이다. 이 Plan의 F-64 Task(`T-F64-01`)는 **my-board의 F-30 화면이 실제로 구현된 뒤에만 시작**할 수 있다(코드가 없으면 채울 슬롯이 없음) — my-board `T-F30-02`를 하드 선행으로 둔다 |
| auth-onboarding (웹뷰 브리지 패턴) | 소프트 | approved, 구현됨 | `REQUEST_SOCIAL_TOKEN`/`SOCIAL_TOKEN_RESULT`, `AUTH_LOGOUT`과 같은 "네이티브가 값을 요청/전달하고 웹이 구독" 패턴을 그대로 따른다(`lib/bridge/`에 구독 함수 추가, Zod 검증, 계약 밖 메시지 무시). 새 코드 의존은 없고 패턴만 참고 |
| MEO-30 Firebase 인프라 설정 (Plan 아님, Linear 이슈) | 하드 | In Progress, 미완료 | 실제 Firebase 프로젝트 생성, BE용 서비스 계정 자격증명(`FCM_CREDENTIALS_PATH`) 발급·운영 환경변수(`FCM_ENABLED=true`) 설정, 모바일용 `google-services.json`/`GoogleService-Info.plist`·iOS APNs 키 발급이 범위다. `global/infrastructure/fcm`(`FcmConfig`·`FcmSender`·`FcmProperties`) 코드 자체는 이미 스캐폴드에 있고 이 Plan은 그대로 재사용하지만, `application.yml`/`application-prod.yml`의 `fcm.enabled` 기본값이 `false`라 **이 이슈가 끝나기 전까지는 실제 푸시가 발송되지 않는다**(코드 작성·단위 테스트는 `FcmSender` 모킹으로 가능해 막히지 않음). `T-F60-02`(FE-mobile)의 "선행 준비물"과 `T-F60-99`(실서버 연동 확인)가 이 이슈에 의존한다 |

## 결정 사항

- **FCM 기기 토큰 저장(2026-12-24 확정, 사용자 승인)**: `Member`에 nullable `fcm_token` 컬럼 1개를 추가한다(별도 `device_token` 테이블 아님 — 현재 아키텍처상 로그인은 사실상 한 기기 기준이라는 전제, 여러 기기 동시 로그인·동시 푸시가 필요해지면 그때 테이블로 분리). **데이터 모델 변경, 승인 필요** (아래 표).
- **F-62(토마토 썩음) 배치 방식**: 저장소에 `@Scheduled` 전례가 없어(`grep` 결과 0건, `@EnableScheduling`은 `MeottoApiApplication`에 이미 켜져 있음) Spring `@Scheduled`(cron, 매일 1회)로 새로 만든다(제안, 승인 대상). 재발송 간격(7일 배수)은 **새 컬럼 없이** 계산한다: 매일 같은 시각에 도는 배치에서 `daysSinceLastActive = 오늘 - lastActiveAt` 를 구해 `daysSinceLastActive >= 7 && (daysSinceLastActive - 7) % 7 == 0`이면 발송한다. 배치가 매일 정확히 같은 시각에 돈다는 전제에서는 정확히 7, 14, 21...일째에만 발송되고, 별도 "마지막 발송 시각" 컬럼이 없어도 안전하다(제안, 승인 대상).
- **F-63(보내기 리마인드) "오늘 이미 보낸 사용자" 판정**: 새 컬럼 없이 `StampRepository`에 "이번 사용자가 오늘(Asia/Seoul) 보낸 Stamp가 있는지" 조회 메서드를 추가해 판정한다(home의 "이번 달" 범위 조회와 같은 패턴, 날짜만 하루 단위로 좁힘).
- **`lastActiveAt` 갱신 시점(2026-12-24 확정, 2026-12-28 PR #233 리뷰로 호출 시점 확대, 2026-12-31 T-F60-00 구현 반영으로 C-2까지 확대)**: 별도 "하트비트" API를 새로 만들지 않고, **토큰 등록 API(C-1) 호출 시 항상 `lastActiveAt`을 갱신**한다. 단, **앱 부트스트랩(첫 로드) 때만 부르면 부족하다** — 이 앱은 웹뷰 기반이라 백그라운드에 있다가 다시 열 때 페이지를 새로 로드하지 않으므로, 매일 쓰더라도 완전히 껐다 켜지 않으면 `lastActiveAt`이 갱신되지 않아 F-62(토마토 썩음)가 잘못 나갈 수 있다. 그래서 C-1은 **부트스트랩 시 1회**뿐 아니라 **앱이 포그라운드로 돌아올 때마다**도 호출한다(네이티브는 `AppState`가 `active`로 바뀔 때, 웹은 `visibilitychange`로 `visible`이 될 때 — 둘 다 이미 열려 있는 웹뷰에 메시지를 보내거나 웹이 직접 호출하면 되므로 새 브리지 메시지는 필요 없다. 다만 웹 구독 시작이 첫 전송보다 늦을 수 있어 웹이 결과를 다시 요청하는 `REQUEST_PUSH_TOKEN`을 2026-12-31에 추가했다(브리지 표 참고)). 토큰 발급 가능 여부와 무관하게 호출한다(토큰이 없으면 `fcmToken: null`로 호출 — 등록은 스킵하되 접속 시각은 갱신됨). **C-2(토큰 해제)도 호출 시 `lastActiveAt`을 갱신한다** — 로그아웃·탈퇴도 실제 접속 활동이라 반영하는 쪽이 `lastActiveAt` 데이터의 정확도가 높고, F-62 판정(마지막 접속일 기준 7일 배수)에 해가 되지 않는다.
- **F-60 알림 데이터 페이로드**: FCM `data`에 `{ type: "stamp", stampId }`를 담아 보낸다(F-62/63은 `{ type: "home" }`). 네이티브가 알림 탭 시 이 `data`로 웹뷰 딥링크 경로를 만든다(제안, 승인 대상). **경로(2026-12-30 확정, MEO-178)**: `{ type: "stamp", stampId }` → `/new-letters?stampId=<id>`(home의 F-13 라우트, `stampId`는 양의 정수만. 웹이 쿼리를 아직 쓰지 않아도 화면은 열린다), `{ type: "home" }` → `/`, 그 밖의 `data`는 무시. 앱이 종료 상태에서 탭하면 이 경로를 웹뷰 시작 경로로 쓰고, 백그라운드에서 탭하면 열려 있는 웹뷰를 이 경로로 이동한다. 로그인 상태가 아니면 이동하지 않는다.
- **F-64 인앱 배너는 BE API를 새로 만들지 않는다(2026-12-24 확정, 2026-12-27 재검토·정정 — PR #233 리뷰 반영)**: 노출 조건·재노출 판정 둘 다 이미 구현된 **home의 C-2(`GET /api/home/new-letters`)** 응답을 그대로 쓴다(`newLetterCount`만으로는 부족함을 재검토 중 확인 — 아래 사유). 응답 배열이 비어 있지 않으면 배너를 노출한다. "`X`를 누르면 다음 새 토마토 오기 전까지 다시 노출 안 됨"은 **닫은 시점에 응답에 있던 항목들의 `id` 중 최댓값(`maxSeenUnreadId`)**을 로컬에 저장해, 이후 조회한 안 읽은 목록에 그 값보다 큰 `id`가 하나라도 있으면 다시 노출하는 방식으로 구현한다. (최초 2026-12-24 결정은 "닫을 때의 `newLetterCount`를 저장해 비교"였는데, 예를 들어 3개에서 닫고 1개를 읽어 2개가 남은 뒤 새 토마토 1개가 더 와서 다시 3개가 되면 저장값과 같아져 배너가 안 뜨는 결함이 있었다 — `id` 최댓값 비교로 바꿔 해결함. `newLetterCount`만 쓰는 방식은 폐기한다.)
- **FCM 토큰 중복 저장 방지(2026-12-27 확정, PR #233 리뷰 반영)**: 토큰은 기기 단위인데 저장은 회원 단위라, 로그아웃 시 C-2(토큰 해제) 호출이 실패하면(세션 만료 401, 네트워크 오류 등) 이전 사용자의 토큰이 남아 같은 기기에 로그인한 다음 사용자에게 남의 푸시(발신자 이름 포함)가 갈 수 있다. 막는 방법 둘:
  1. C-1(토큰 등록) 처리에서, 저장하려는 토큰을 **다른 회원**이 이미 갖고 있으면 그 회원의 `fcm_token`을 먼저 `null`로 비운 뒤 저장한다(`MemberRepository.findByFcmToken(token)`로 조회).
  2. 회원탈퇴 시 토큰 해제를 FE의 C-2 호출에만 맡기지 않는다 — `MemberService.withdraw()`(`softDelete()` + `authService.logout()`)에서 BE가 직접 `fcmToken`을 비운다.
- **로그아웃, 회원탈퇴 때 웹의 토큰 해제 순서(2027-01-01 확정, 사용자 승인, MEO-180)**:
  - 로그아웃: 새 C-1 막기 → 이미 나간 C-1이 끝나기를 기다림 → C-2 → 로그아웃 API → `AUTH_LOGOUT` 전송과 로그인 화면 이동. 로그아웃이 성공하면 쿠키가 지워져 C-2가 401이 되므로 C-2를 먼저 부른다. C-1을 막고 기다리는 이유는 C-2보다 늦게 처리된 C-1이 지운 토큰을 다시 저장할 수 있어서다.
  - C-2가 실패하거나 C-1 대기와 C-2를 합쳐 3초를 넘으면 C-2를 취소하고 그대로 로그아웃한다(알림 때문에 로그아웃이 막히지 않게). 로그아웃이 실패해 로그인이 유지되면 C-1을 다시 불러 토큰을 되살린다.
  - 회원탈퇴: 웹은 C-2를 부르지 않는다. 서버가 탈퇴 처리에서 직접 비우고(위 2번), 웹이 먼저 비우면 탈퇴가 실패했을 때 계정은 남고 알림만 끊긴다. 대신 탈퇴 요청 전에 새 C-1을 막고 진행 중인 C-1을 최대 3초 기다린다. 성공 뒤에도 막아 두어 완료 팝업이 떠 있는 동안 C-1이 401을 받아 로그인 화면으로 넘어가는 일을 막는다. 탈퇴가 실패하면 C-1을 다시 부른다.
  - 로그아웃과 탈퇴가 겹치면 하나라도 진행 중인 동안 C-1을 막고, 모두 실패했을 때만 다시 부른다. 진행 중에 다른 화면을 다녀와도 풀지 않는다(PR #303 리뷰 반영).
  - 남는 한계: C-2가 실패하거나 C-1이 3초 안에 끝나지 않아 C-2 없이 로그아웃되면 그 기기에서 누군가 다시 로그인할 때까지 이전 사용자의 푸시가 올 수 있다. 없애려면 서버 로그아웃(`AuthService.logout()`)에서도 `fcmToken`을 비워야 한다(BE, 이번 범위 밖).
- **`notificationEnabled` null 처리 통일(2026-12-27 확정, PR #233 리뷰 반영)**: `member.notification_enabled`는 `BIT(1) NULL`이고(`V1__init_member.sql`), 가입 직후 `null`이면 FE는 On으로 취급한다(`mypage-settings.md` 결정). 이 Plan도 같은 기준으로 **발송 조건을 "`notificationEnabled == false`만 제외(= `null` 또는 `true`면 발송)"로 F-60·F-62·F-63 전부 통일**한다. (초안에서 F-63만 `notificationEnabled == true`로 써서 `null`인 회원이 F-60은 받고 F-63은 못 받는 모순이 있었다 — 아래 "기술 설계"의 F-63 서술도 함께 고쳤다.)
- **F-61(찌르기)은 Spec "범위 밖"이라 이 Plan에 포함하지 않는다.**

## 기술 설계

- 신규 도메인 `domain/notification`: `NotificationService`(application/service, 토큰 등록/해제, 발송 트리거), `NotificationScheduler`(application/scheduler, F-62·F-63 `@Scheduled` 배치). 새 Entity는 없다(토큰은 `Member`에 컬럼으로, 발송 이력은 저장하지 않는다 — 결정 사항의 날짜 계산 방식 참고).
- **크로스 도메인 호출 방향**: `NotificationService`/`NotificationScheduler`는 `MemberRepository`(fcmToken, notificationEnabled, lastActiveAt 조회·갱신), `StampRepository`(F-63 오늘 발신 여부 조회)를 이 저장소의 기존 컨벤션대로 직접 주입해 쓴다(home의 `HomeService`가 `StampRepository`/`MemberRepository`를 직접 쓰는 것과 같은 패턴).
- **F-60은 서비스 직접 호출이 아니라 트랜잭션 커밋 후 이벤트로 발송한다(2026-12-27 확정, PR #233 리뷰 반영)**: `StampService`는 클래스 레벨 `@Transactional`이고 `FcmSender.sendToToken`은 `@Async`라서, `notifyReceiver()`에서 `NotificationService`를 바로 호출하면 **`StampService.send()`의 트랜잭션이 커밋되기 전에 푸시가 나갈 수 있다** — 이후 롤백되면 존재하지 않는 도장의 푸시가 나가고, 수신자가 알림을 아주 빨리 탭하면 F-13이 아직 커밋 전이라 404를 낼 수 있다. 그래서 `StampService.notifyReceiver()`는 `ApplicationEventPublisher`로 `StampReceivedEvent(receiverId, senderDisplayName, stampId)`만 발행하고, `NotificationService`의 `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` 메서드가 그 이벤트를 받아 실제 발송을 한다(스프링 표준 기능, 새 의존성 없음). 트랜잭션이 롤백되면 `AFTER_COMMIT` 리스너 자체가 호출되지 않아 미발송이 보장된다.
- 실제 FCM 발송은 이미 있는 `global/infrastructure/fcm/FcmSender.sendToToken(token, FcmMessage)`를 그대로 쓴다(새로 만들지 않음). `fcmToken`이 `null`이거나 `notificationEnabled == false`(F-60~63만, F-64 제외. `null`/`true`는 발송 — "결정 사항" 참고)면 `NotificationService`가 호출 자체를 하지 않는다.
- F-60: `StampService.notifyReceiver()`가 `StampReceivedEvent`를 발행 → `NotificationService`의 `AFTER_COMMIT` 리스너가 `notifyNewStamp(receiverId, senderDisplayName, stampId)` 실행(`StampReceivedEvent(receiverId, senderDisplayName, stampId)` — FCM `data`의 `stampId`를 채우려면 이벤트에 도장 ID가 있어야 한다. T-F60-01 구현에 이미 반영됨, 2026-12-31 Plan 정정). `senderDisplayName`은 `senderType == GUEST`면 `"누군가"`, 아니면 발신자 닉네임(`MemberRepository` 조회).
- F-62: 매일 1회 전체 회원 중 `notificationEnabled != false`이고 `lastActiveAt`이 7일 배수만큼 지난 사람에게 발송(결정 사항의 날짜 계산 방식).
- F-63: 매일 저녁 8시, `notificationEnabled != false`이고 오늘(Asia/Seoul) 발신 Stamp가 없는 회원에게 발송(F-60·F-62와 같은 기준으로 통일 — "결정 사항" 참고).
- F-64: BE 변경 없음(결정 사항 참고). FE 전용.

## 웹뷰 브리지 메시지 계약

| 방향 | 메시지 | payload | 설명 | 상태 |
|---|---|---|---|---|
| 네이티브 → 웹 | `PUSH_TOKEN_RESULT` | `{ status: "granted", token: string }` \| `{ status: "denied" }` \| `{ status: "unavailable" }`(FCM 토큰을 받을 수 없는 경우: Firebase 설정 파일 없이 만든 빌드, 에뮬레이터·시뮬레이터, 권한 확인이나 토큰 발급 실패. 일반 브라우저는 이 메시지 자체가 오지 않으므로 웹이 같은 처리를 한다) | 웹뷰 첫 로드 후 네이티브가 알림 권한 요청→FCM 토큰 발급을 시도한 결과를 1회 전달(`AUTH_STATE`와 같은 타이밍). 로그인 전 화면에서 첫 로드가 일어나면 웹이 로그인 뒤 페이지를 새로 로드하지 않아 이 메시지를 놓칠 수 있으므로, 웹이 `AUTH_LOGIN_SUCCESS`를 보내면 권한 창 없이 한 번 더 보낸다. 이후 로그인 상태에서 앱이 백그라운드에서 포그라운드로 돌아올 때마다(`AppState` `background`→`active`) 권한 창 없이 다시 확인해 같은 메시지를 다시 보낸다(2026-12-30 확정, MEO-178 — 웹은 받을 때마다 C-1 호출, `visibilitychange`와 겹쳐 두 번 불려도 C-1은 멱등이라 무해). 알림 탭으로 네이티브가 새 페이지를 열면 그 페이지 로드에서도 `AUTH_STATE`와 함께 다시 보낸다. `granted`면 웹이 C-1에 토큰을 실어 보내고, `denied`·`unavailable`이면 토큰 없이 C-1을 호출(하트비트 목적) | 제안, 승인 대상 |
| 웹 → 네이티브 | `REQUEST_PUSH_TOKEN` | 없음 | 웹이 `PUSH_TOKEN_RESULT` 구독을 시작했을 때(하이드레이션 뒤) 보낸다. 네이티브는 권한 창 없이 다시 확인해 `PUSH_TOKEN_RESULT`로 답한다. 웹 구독이 `onLoad` 직후 첫 전송보다 늦게 시작되면 이미 로그인된 상태로 앱을 켠 사용자의 토큰 등록이 앱 복귀 때까지 늦어지는 문제를 막는다(2026-12-31 확정, 사용자 승인, MEO-178/MEO-179 세션 협의) | 확정 |

## 프론트엔드 범위

- web: 공통 준비(쿼리 키·엔드포인트 상수, `PUSH_TOKEN_RESULT` 구독, 앱 부트스트랩 시 C-1 호출), 알림 탭 딥링크 수신 후 라우팅(F-60 메시지 상세로 이동은 home의 F-13 라우트 재사용), F-64 인앱 배너(my-board F-30 빈 슬롯을 채움, `GET /api/home/new-letters` 재사용), mypage-settings 로그아웃 플로우에 C-2(토큰 해제) 호출 연동, 로그아웃과 회원탈퇴 중 C-1 차단
- mobile: 알림 권한 요청, FCM 토큰 발급(`expo-notifications` 또는 동등 라이브러리, 의존성 추가 승인 필요), `PUSH_TOKEN_RESULT` 전송, 알림 탭 시 `data`를 읽어 웹뷰를 해당 경로로 열기(백그라운드/종료 상태에서 탭했을 때)

## 백엔드 범위

- 신규 도메인 `domain/notification`(토큰 등록/해제, 발송 트리거, 스케줄러). 기존 `global/infrastructure/fcm`(`FcmSender`, `FcmConfig`, `FcmProperties`)은 그대로 재사용, 변경 없음. `domain/member`(`fcm_token` 컬럼 추가), `domain/stamp`(`notifyReceiver()` 자리 채움, F-63용 조회 메서드 추가)에 걸쳐 있다.

## 데이터 모델 변경 (승인 필요)

| 대상 | 변경 | 비고 |
|---|---|---|
| `member` 테이블 | 컬럼 추가: `fcm_token VARCHAR(255) NULL` | 기기 FCM 토큰 1개만 저장(멀티 디바이스 미지원, 결정 사항 참고). 로그인마다 최신 값으로 덮어쓴다 |

## API 계약

| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | POST | /api/notifications/fcm-token | 필요 | `{ fcmToken: string \| null }` | 204 (호출 시 `lastActiveAt` 항상 갱신, `fcmToken`이 `null`이 아니면 저장. 저장 전 같은 토큰을 가진 다른 회원이 있으면 그 회원의 토큰을 먼저 `null`로 비움 — "결정 사항" 참고) | - | F-60, F-62, F-63 | 확정 |
| C-2 | DELETE | /api/notifications/fcm-token | 필요 | - | 204 (호출 시 `lastActiveAt` 항상 갱신, 저장된 토큰을 `null`로 비움, 토큰이 이미 없어도 204, 멱등) | - | F-60, F-62, F-63 | 확정 |

- 공통: 응답 상태코드와 오류 형식은 `backend/CLAUDE.md`의 "API 응답 표준"을 따른다 (`{ name, message }`).
- `mypage-settings.md:55`의 로그아웃 시 푸시 토큰 해제가 부르는 API가 이 Plan의 C-2다(회원탈퇴는 2027-01-01부터 서버가 직접 비우고 웹은 부르지 않음, "결정 사항" 참고). 순서(C-1=등록, C-2=해제)를 그 문서의 기대와 맞췄다.
- F-60~F-64 전체에 걸쳐 새 조회/발송 API는 C-1·C-2 둘뿐이다(F-62·F-63은 내부 스케줄러, F-64는 BE 변경 없음 — 결정 사항 참고). 새 엔드포인트이므로 승인 대상이다.
- Swagger에 `/api/notifications*` 경로가 전혀 없음을 확인했다(2026-12-24 조회) — 표 초안 그대로 둔다.

## 구현 순서와 의존성

0. **MEO-30(Firebase 인프라 설정)** — 코드 작성(1~5단계)은 이 이슈 없이도 진행 가능하지만, 실제 푸시 발송·`T-F60-99`는 이 이슈가 끝나야 의미가 있다
1. API 계약 표 승인(C-1~C-2), 데이터 모델(`fcm_token` 컬럼) 승인, 브리지 메시지(`PUSH_TOKEN_RESULT`) 승인
2. 공통 준비 `T-F60-00`(BE, 토큰 등록/해제+컬럼), `T-F60-03`(FE-web, 공통 준비) ∥ `T-F60-02`(FE-mobile, 토큰 발급·브리지 — MEO-30의 모바일 설정 파일 선행)
3. F-60(`T-F60-01`), F-62(`T-F62-01`), F-63(`T-F63-01`) BE Task들 — `T-F60-00` 이후 병렬 가능
4. `T-F60-04`(mypage-settings 로그아웃 FE 연동), `T-F60-05`(회원탈퇴 BE 토큰 해제) — `T-F60-00` 이후 가능
5. F-64(`T-F64-01`)는 my-board `T-F30-02`(FE 구현)가 끝난 뒤에만 시작
6. 실서버 연동 확인 `T-F60-99` — MEO-30 완료 필수

## 테스트 전략

- BE: `NotificationServiceTest` — 토큰 등록/해제(멱등), **같은 토큰을 가진 다른 회원의 토큰이 null로 비워지는지**, `notifyNewStamp`(비회원 발신 "누군가" 치환, `notificationEnabled==false`면 미발송, `null`/`true`면 발송, `fcmToken` 없으면 미발송), F-63 "오늘 발신 여부" 조회(`notificationEnabled` null/true/false 세 경우 모두). `NotificationSchedulerTest` — F-62 7일 배수 경계(6일째 미발송, 7일째 발송, 8~13일째 미발송, 14일째 재발송), F-63 저녁 8시 트리거 시 오늘 발신자 제외. `StampServiceTest`(기존 파일에 추가) — **`send()` 성공 시 `StampReceivedEvent`가 발행되는지**(리스너 실행 여부가 아니라 이벤트 발행 자체를 검증, `ApplicationEventPublisher`를 모킹), 예외로 롤백되면 이벤트가 발행되지 않는지. 실제 "커밋 후에만 리스너가 실행되는지"는 순수 단위 테스트로는 검증하기 어려워 `@SpringBootTest` 통합 테스트나 수동 확인으로 남긴다(테스트 전략 하단 "사람이 확인할 AC" 참고). 실제 FCM 호출은 `FcmSender`를 모킹해 발송 "시도 여부"만 검증(실제 푸시 수신은 수동 확인 대상)
- FE-web: 훅·컴포넌트(Vitest+RTL) — `PUSH_TOKEN_RESULT` 파싱·무시 규칙, 부트스트랩 시 C-1 호출(토큰 유무 둘 다), F-64 배너 노출 조건(`GET /api/home/new-letters` 응답이 비어있지 않음)과 재노출 판정(`id` 최댓값 비교, 리뷰에서 지적된 "카운트만 비교하면 놓치는 경우" 포함)
- FE-mobile(jest-expo, MEO-58로 설치됨): 권한 허용/거부/불가 결과 변환, `PUSH_TOKEN_RESULT` 전송 시점(첫 로드, 오류 후 재로드, `background`→`active` 재전송, 알림 탭 이동 후 재전송), 알림 `data` → 경로 변환과 중복 탭 무시. 실제 푸시 수신과 탭 이벤트는 dev build 실기기 수동 확인 대상(모바일 E2E 도구(Maestro) 미설치)
- 사람이 확인할 AC: 실제 기기에서 푸시 수신·탭 딥링크(F-60~63 전부, 모바일 테스트 도구 미설치), F-62·F-63 실제 발송 시각(스케줄러는 단위 테스트로 로직만 검증, 운영 환경 cron 동작은 배포 후 확인), **F-60이 `StampService.send()` 트랜잭션 커밋 후에만 실제로 발송되는지(롤백 시 미발송 포함)는 통합 테스트 또는 로컬 수동 확인**(예: 트랜잭션 안에서 강제 예외를 던져 FCM 호출이 안 일어나는지 로그로 확인)

## Tasks

| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F60-00 | FCM 토큰 등록/해제 API(C-1, C-2), `member.fcm_token` 컬럼 추가(스키마 승인 필요), 토큰 등록·해제 둘 다 `lastActiveAt` 갱신, **같은 토큰을 가진 다른 회원의 토큰을 null로 비우는 처리(`MemberRepository.findByFcmTokenAndDeletedAtIsNull`)** | BE | F-60, F-62, F-63 | backend/src/main/java/com/meotto/api/domain/notification/**, backend/src/main/java/com/meotto/api/domain/member/domain/entity/MemberEntity.java, backend/src/main/java/com/meotto/api/domain/member/domain/repository/MemberRepository.java, backend/src/main/resources/db/migration/ | 데이터 모델 승인 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-174 — 완료 |
| T-F60-01 | F-60 새 토마토 알림 발송: `StampService.notifyReceiver()`가 `StampReceivedEvent` 발행, `NotificationService`의 `@TransactionalEventListener(AFTER_COMMIT)`가 수신해 발송(커밋 전 발송 방지), 비회원 발신 "누군가" 치환 | BE | F-60 AC | backend/src/main/java/com/meotto/api/domain/notification/**, backend/src/main/java/com/meotto/api/domain/stamp/application/service/StampService.java | T-F60-00 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-123(send-stamp T-F23-03과 연결, 신규 생성 안 함) |
| T-F60-05 | 회원탈퇴 시 BE가 직접 `fcm_token`을 비움(`MemberService.withdraw()`에 추가) | BE | F-60 AC (탈퇴 후 미발송, 토큰 충돌 방지) | backend/src/main/java/com/meotto/api/domain/member/application/service/MemberService.java | T-F60-00 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-175 |
| T-F62-01 | F-62 토마토 썩음 스케줄러(7일 배수 경과자 발송) | BE | F-62 AC | backend/src/main/java/com/meotto/api/domain/notification/** | T-F60-00 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-176 |
| T-F63-01 | F-63 보내기 리마인드 스케줄러(저녁 8시, 오늘 발신자 제외), `StampRepository` 오늘 발신 조회 메서드 추가 | BE | F-63 AC | backend/src/main/java/com/meotto/api/domain/notification/**, backend/src/main/java/com/meotto/api/domain/stamp/domain/repository/StampRepository.java | T-F60-00 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-177 |
| T-F60-04 | 로그아웃 시 C-2(토큰 해제) 호출 연동, 로그아웃과 회원탈퇴 중 C-1 차단(회원탈퇴의 토큰 해제는 BE가 처리, "결정 사항" 참고) | FE-web | F-60 AC (비회원·세션종료 후 미발송) | frontend/apps/web/src/components/features/account/** (mypage-settings 기존 로그아웃·탈퇴 플로우 수정), frontend/apps/web/src/components/features/notification/**, frontend/apps/web/src/lib/notification/**, frontend/apps/web/src/app/providers.tsx(feature끼리 직접 import하지 않도록 context로 연결, 2027-01-01 사용자 승인) | T-F60-00, T-F60-03 | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-180 |
| T-F60-02 | 네이티브 알림 권한 요청·FCM 토큰 발급, `PUSH_TOKEN_RESULT` 전송, `AppState` `active` 복귀 시 웹에 알려 C-1 재호출 유도, 알림 탭 시 `data` 기반 웹뷰 딥링크 이동 | FE-mobile | F-60, F-62, F-63 (탭 시 이동) | frontend/apps/mobile/src/**, frontend/apps/mobile/package.json, frontend/pnpm-lock.yaml | 브리지 `PUSH_TOKEN_RESULT` 승인, 의존성 추가 승인(알림 라이브러리). **선행 준비물**(PR #233 리뷰 반영): Firebase 프로젝트 설정 파일(Android `google-services.json`, iOS `GoogleService-Info.plist`), iOS 푸시용 APNs 키, EAS 빌드 설정 연결(`eas.json`, PR #219에서 추가됨). Expo Go는 원격 푸시를 받을 수 없어 dev build가 필요하다 | cd frontend && pnpm lint && pnpm check-types && pnpm test. 수동 확인: dev build 실기기 권한 허용·거부, 알림 탭 딥링크, 백그라운드→포그라운드 복귀 시 재호출(모바일 E2E 도구(Maestro) 미설치) | MEO-178 |
| T-F60-03 | 웹 공통 준비: notification 쿼리 키·엔드포인트 상수, `PUSH_TOKEN_RESULT` 구독과 구독 직후 `REQUEST_PUSH_TOKEN` 전송, 앱 부트스트랩 시 C-1 호출(토큰 유무 모두), `visibilitychange`로 `visible` 복귀 시 C-1 재호출 | FE-web | F-60, F-62, F-63 (공통) | frontend/apps/web/src/components/features/notification/**, frontend/apps/web/src/app/(protected)/layout.tsx, frontend/apps/web/src/app/providers.tsx(앱이 `PUSH_TOKEN_RESULT`를 첫 로드 때 1회만 보내 로그인 화면에서 시작하면 놓치므로 루트에서 받아 메모리에 보관, 2026-12-30 사용자 승인), frontend/apps/web/src/lib/bridge/subscribePushTokenResult.ts, frontend/apps/web/src/mocks/handlers/notification.ts. 앱 안에서 메시지를 기다리는 시간은 3초(넘으면 `fcmToken: null`로 먼저 부름). 그 뒤에는 앱이 `PUSH_TOKEN_RESULT`를 보낼 때마다 결과와 관계없이 C-1을 다시 부름(MEO-178의 복귀 시 재전송 대응. 요청이 진행 중이면 아직 안 보낸 토큰만 끝난 뒤 보냄), 일반 브라우저는 기다리지 않고 즉시 `null`로 호출 | 계약 C-1 확정, 브리지 `PUSH_TOKEN_RESULT` 승인 | cd frontend && pnpm lint && pnpm check-types && pnpm test(부트스트랩·포그라운드 복귀 둘 다 호출되는지) | MEO-179 |
| T-F60-06 | 알림을 탭하면 해당 편지 바로 열기: `/new-letters?stampId=<id>`의 `stampId`를 읽어 그 편지 카드에서 시작하고, 시작한 카드만 화면에 보인 편지로 처리. 이미 읽은 편지일 때의 동작은 **[논의 필요]** | FE-web | F-60 AC (탭 시 해당 메시지) | frontend/apps/web/src/app/(protected)/new-letters/page.tsx, frontend/apps/web/src/components/features/home/components/NewLettersScreen/** | T-F60-02, 이미 읽은 편지 동작 결정 | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-186 |
| T-F64-01 | F-64 인앱 배너(my-board F-30 메인 빈 슬롯 채움): `GET /api/home/new-letters` 재사용, 닫은 시점 안 읽은 `id` 최댓값을 로컬에 저장해 더 큰 `id`가 생기기 전까지 재노출 안 함 | FE-web | F-64 AC | frontend/apps/web/src/components/features/board/** (my-board 구현 파일) | my-board `T-F30-02`(MEO-162, 구현 완료 후) | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-181 |
| T-F60-99 | 실서버 연동 확인 | FE-web | F-60~F-64 | - | T-F60-00, T-F60-01, T-F62-01, T-F63-01 | 수동 확인: 실제 기기 푸시 수신·딥링크, F-64 배너 노출/닫기(모바일 테스트 도구 미설치인 부분은 "미검증") | MEO-182 |

AC 연결: "도장 수신 시 F-60 발송" → T-F60-00, T-F60-01. "F-60 표시명에 비회원은 누군가" → T-F60-01. "F-62 7일 경과·7일마다 재발송" → T-F62-01. "F-63 저녁 8시·오늘 발신자 제외" → T-F63-01. "알림 Off면 푸시 미발송(null/true는 발송), F-64는 무관" → T-F60-00·T-F62-01·T-F63-01(발송측 체크, null 처리 통일), T-F64-01(배너는 토글과 무관하게 동작). "푸시 탭 시 이동" → T-F60-02(화면 이동), T-F60-06(해당 편지 바로 열기). "비회원에게 푸시 미발송" → 아키텍처상 자동 충족(비회원은 Member가 아니라 토큰 자체가 없음, 별도 Task 불필요). "F-64 노출 조건·닫기 후 미노출" → T-F64-01. 연결되지 않은 AC 없음. (T-F60-05는 Spec AC에 직접 연결되는 항목은 아니고, 리뷰에서 지적된 토큰 충돌 방지를 위한 방어 조치다.)

## 보류 질문

- **[논의 필요, 2026-12-30]** F-60 알림을 탭했는데 그 편지를 이미 읽었으면 무엇을 보여줄지 — 편지 화면은 안 읽은 편지만 조회(`GET /api/home/new-letters`)해서 이미 읽은 편지는 목록에 없다. `T-F60-06`(MEO-186) 시작 전에 정한다.
- **[논의 필요, Spec 원문]** F-63 발송 시각을 사용자가 선택할 수 있게 할지 — 현재는 저녁 8시 고정으로 구현(`T-F63-01`). 선택 기능이 필요해지면 별도 Task로 추가한다.
- **[논의 필요, Spec 원문]** F-63이 광고성 정보에 해당해 수신 동의·야간 발송 동의가 별도로 필요한지 — 출시 전 법무 확인 필요. 이 Plan은 `notificationEnabled` 토글 하나로 F-60~63을 묶어서 가정하고 구현하되, 확인 결과에 따라 F-63만 별도 동의 플래그가 필요해지면 `member` 테이블에 컬럼을 추가하는 후속 변경이 생길 수 있다.
- ~~F-64 인앱 배너 Figma 존재 여부~~ **해소됨(2026-12-28, PR #233 리뷰 반영)**: 11/30·12/14 섹션은 홍보용 이미지 위주 섹션이라 거기에 배너가 없는 것을 "뺐다"는 근거로 볼 수 없고, 실제 앱 화면이 계속 추가되고 있는 11/16 섹션(`node-id=7931-6486`)에는 배너가 그대로 있다는 리뷰 확인을 받았다. **배너 유지로 확정**하고 더 이상 디자이너 확인 대상이 아니다.
