# Plan: 내 칭찬판 (My)

- Spec: docs/specs/my-board.md
- F-ID: F-30 ~ F-35
- 상태: approved (2026-12-29 팀원 승인, PR #232)
- 선행 Plan: `mypage-settings`(F-40~F-45, 진입점) 소프트 / `friends`(F-50~F-54, friendship) 하드 / `send-stamp`(F-20~F-24, Stamp 생성) 하드(approved, 구현됨) / `home`(F-13, 읽음 처리) 하드(approved, 구현됨) / `notifications`(F-64, 알림 배너) 소프트(범위 축소로 회피)
- Linear 상위 이슈: FE MEO-154, BE MEO-155

## 선행 Plan과 가정

| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| mypage-settings (F-40~F-45) | 소프트 | approved, 구현됨 | 메인 화면 우측 상단 `⋯` 버튼이 계정관리로 이동한다는 라우팅만 가정한다. 실제 화면은 mypage-settings가 이미 구현했다 |
| friends (F-50~F-54, `friendship`) | 하드 | approved, 구현됨 | F-33(친구별 주고받은 토마토) 집계 대상 목록을 `friendship` 테이블과 `FriendshipRepository`(`findAllByMemberIdAndDeletedAtIsNullOrderByCreatedAtDesc` 등)로 그대로 얻는다. 신규 Repository 메서드가 필요하면 이 Plan의 Task에서 추가한다 |
| send-stamp (F-20~F-24, Stamp 생성·전송) | 하드 | approved, 구현됨 | (2026-12-23 재검증, 가정을 실제 구현에 맞게 정정) `StampEntity`는 `id, senderId(Long, nullable), senderType(MEMBER\|GUEST), receiverId(Long), message(nullable), readAt(nullable, 읽음 시각), createdAt`을 가진다. 키워드는 `Stamp`에 직접 없고 별도 `StampKeywordEntity`(`stampId`, `keyword`)와 1:N 조인이며, 키워드 0개(메시지만 있는 도장)도 가능하다(2026-12-09 가정 "키워드 1개 이상"은 틀렸음 — send-stamp AC는 "키워드 또는 메시지 중 하나 이상"). `senderType == GUEST`면 `senderId`가 `null`이라 발신자 닉네임을 조회할 수 없다 |
| home (F-13, 내 토마토 확인) | 하드 | approved, 구현됨 | (2026-12-23 재검증) 실제로는 "그 시점의 미읽음 Stamp 전체"가 아니라 **C-2(`GET /api/home/new-letters`)가 응답한 id 목록만** C-3에서 읽음 처리한다(경쟁 조건 방지, `HomeService.markLettersRead`). my-board는 결과값인 `Stamp.readAt`만 그대로 조회하므로 이 메커니즘 차이가 my-board 설계에는 영향 없다 — 2026-12-09 가정 서술만 정정 |
| notifications (F-64, 인앱 알림 배너) | 소프트 | **미작성** | **범위 축소로 회피**. F-30 메인 화면에 배너가 들어갈 자리만 비워두고(빈 슬롯), 배너 내용·동작(X 닫기 포함)은 이번 Plan 범위 밖이다. notifications Plan이 생기면 그 Plan의 Task가 이 슬롯을 채운다 |
| design-system | 하드(문서) | 구현 대상 아님 | 색상·타이포·버튼 토큰은 `docs/specs/design-system.md` 기준으로 쓴다 |

(2026-12-09 "사용자 목표" 기록 삭제: send-stamp·home Plan 모두 작성·승인·구현·머지 완료되어 목표 달성됨, 2026-12-23. 이 Plan도 그에 맞춰 가정을 전부 실제 구현으로 교체했다 — 기존 `T-F30-03`(가정 재검증) Task는 이번 갱신으로 목적을 다했으므로 Tasks 표에서 제거한다.)

## 결정 사항

- **배지(F-31) 획득 조건(차단 질문 B1 해소, 2026-12-09)**: 배지는 다음 5개 지표 중 하나의 누적치를 기준으로 한다 — 친구 추가 수, 토마토 전달(보낸) 수, 토마토 수령(받은) 수, 토마토 주고받기(합산) 횟수, 출석 횟수. 어느 배지가 어느 지표·몇 회(N)에 매핑되는지는 Spec대로 범위 밖이며, BE는 `BadgeType` enum(지표 + 임계값 상수)으로 관리한다(제안, 승인 대상 — 디자인이 정해지면 enum 값만 바꾸면 되므로 별도 설정 테이블은 두지 않는다).
- **도장 노출 범위(차단 질문 B2 해소, 2026-12-09)**: 내 칭찬판(상자, F-30/F-34)에는 내가 받은 도장만 노출된다. 보낸 도장은 노출되지 않으며, 상세 카드 표기는 항상 `From`이다. 조회 API는 `receiverId = 현재 사용자`로만 필터링한다.
- **출석(출석 N번) 체크 방식**: 별도 "출석하기" 버튼 없이, 앱 접속(세션 시작) 시 FE가 전용 엔드포인트를 한 번 호출해 자동으로 집계한다(제안). 하루 기준은 Asia/Seoul 날짜이며, 신규 `attendance` 테이블에 `(member_id, attended_date)` 유니크 제약으로 하루 중복 집계를 막는다.
- **토마토 주고받기(F-31) 횟수 정의**: 보낸 수 + 받은 수의 합산으로 계산한다(제안, 승인 대상). F-33의 "친구별 주고받은 개수"도 같은 정의(상대와의 보낸+받은 합산)를 쓴다.
- **F-32 상위 N개 기본값**: `limit` 쿼리 파라미터, 기본값 5(제안, 승인 대상). 동률은 키워드 상수 정의 순서로 안정 정렬한다.
- **F-33 정렬**: 주고받은 개수 내림차순(제안, 승인 대상). 동률은 `friendship` 생성 시각 내림차순(최근 추가한 친구 우선, friends F-52와 같은 보조 정렬 기준).
- **F-35(배지 공유)**: Spec상 바텀시트 + 네이티브 공유/저장이라 BE 계약이 필요 없다(FE 전용, 이미 조회된 배지 데이터와 정적 이미지만 사용).
- **비회원 발신 도장의 이름표(2026-12-23 확정)**: `senderType == GUEST`인 도장은 `home.md`와 동일하게 `senderNickname: null`을 반환한다(본인 조회라 F-42/F-43 마스킹과는 무관한 별개 규칙). Spec `my-board.md` F-34·AC에 반영함.
- **탈퇴한 발신자의 도장(2026-12-29 확정, PR #232 리뷰 반영)**: 회원이었다가 탈퇴한 발신자의 `senderNickname`도 `null`이 된다 — 단, 새 분기를 추가하는 게 아니라 **이미 있는 메커니즘이 그대로 적용되는 것**이다. `MemberRepository.findAllByIdInAndDeletedAtIsNull(...)`로 발신자를 배치 조회할 때, 탈퇴(소프트 삭제)한 회원은 `deletedAt IS NULL` 조건에 걸려 조회되지 않으므로 닉네임을 못 찾아 `null`이 된다(home의 `HomeService.resolveDisplayName`과 완전히 같은 동작, `HomeService.java:174` 패턴). **다만 그 도장 자체는 지금 상자에서 사라지지 않는다**: `mypage-settings.md`가 "회원탈퇴 시 보낸/받은 도장도 소프트 삭제" 정책을 이미 확정했지만("stamp 도메인 생성 후로 보류", `mypage-settings.md:24,68`), stamp 도메인이 생긴 지금도 그 cascade를 실제로 구현하는 Task를 아무 Plan도 맡지 않은 상태다. 이 Plan은 그 cascade 구현을 범위에 넣지 않는다(my-board만의 문제가 아니라 전역 정책 구현 공백) — 구현되면 `deletedAt` 필터가 이미 있어 C-1·"전체 토마토 N개"에서 자동으로 빠진다. 누가 그 Task를 맡을지는 이 PR 밖에서 정해야 한다.
- **프로필 이미지 필드 제거 범위 정정(2026-12-23 확정, 2026-12-28 PR #232 리뷰로 범위 축소)**: C-1·C-2(상자 목록, 도장 상세)의 `senderProfileImageUrl`만 뺀다. 이 결정의 원출처는 PR #149 리뷰 코멘트(https://github.com/meotto-side-project/meotto/pull/149#discussion_r4856768956)로, 상자 격자·도장 상세 카드가 Figma상 토마토 아이콘과 이름만 쓰고 프로필 사진을 쓰지 않는다는 내용이었다 — 프로필 이미지 자체를 안 쓰는 게 아니라 그 두 화면만 그렇다. **C-4(주고 받은 토마토 목록)는 Figma에 행마다 아바타가 있어 `profileImageUrl`을 그대로 유지한다**(2026-12-24에 C-1·C-2와 같이 빼버린 것은 범위를 잘못 넓힌 실수였다). `home.md`의 "Figma가 프로필 이미지를 쓰지 않는다"는 문구도 같은 PR #149 코멘트가 출처이며 home의 화면(상자·편지 카드)에 한정된 결론이다.
- **F-33 "주고 받은 토마토" 목록 노출 방식(2026-12-24 확정, 2026-12-28 PR #232 리뷰로 근거 정정)**: 메인 화면 안에서 전체 친구 목록을 스크롤로 다 보여주며, 별도 "전체보기" 화면이나 상위 N명 제한을 두지 않는다. C-4는 이미 친구 전체 목록을 한 번에 반환하므로 API 계약 변경은 없다. (근거 정정: Figma에는 실제로 `전체보기` → 친구 선택 → 그 친구와의 토마토 기록(보낸/받은) → 상세 카드로 이어지는 화면이 있다. 이 Plan이 그 흐름 전체를 만들지 않는 이유는 "Figma와 다르게 가기로 해서"가 아니라, **그 흐름이 friends F-53("친구 칭찬판"의 주고받은 기록)과 같은 성격의 화면이고 F-53 쪽도 이미 MVP 이후로 미뤄둔 범위이기 때문**이다 — my-board만 먼저 그 깊이를 구현하면 균형이 안 맞는다. friends Plan이 F-53의 "주고받은 기록"을 구현할 때 이 Plan도 같이 맞출 수 있다.)
- **F-34 키워드 0개/메시지 없는 도장의 표시(2026-12-29 확정, PR #232 리뷰 반영)**: `StampKeywordEntity`가 별도 조인이라 키워드 0개(메시지만 있는 도장)도, 메시지 `null`(키워드만 있는 도장)도 가능하다(send-stamp F-21 AC: 둘 중 하나 이상만 필수, 둘 다 없는 경우는 없음). 상세 카드는 **키워드가 없으면 칩 영역 전체를 숨기고, 메시지가 없으면 메시지 영역을 숨긴다**(제안 — 빈 영역을 그대로 두는 대신 숨기는 쪽을 택함, Figma에 이 상태의 시안은 없음). Spec `my-board.md` F-34·AC에 반영함.

## 기술 설계

- 신규 도메인 `domain/board`(조회 전용: 상자 목록, 도장 상세, 많이 받은 칭찬, 친구별 교환 집계)와 `domain/attendance`(체크인, 신규 저장이 필요한 유일한 부분). 배지(`domain/badge` 또는 `board` 하위, 아래 결정)는 조회 전용이라 별도 테이블 없이 `domain/board`에 둔다.
- `domain/board`는 `domain/stamp`의 `StampEntity`/`StampKeywordEntity`를 직접 조회한다(home의 `HomeService`가 `StampRepository`를 직접 주입해 쓰는 것과 같은 패턴, 새 테이블 없음). FK는 `Long senderId(nullable)`/`receiverId`로만 쓰고 JPA 연관관계를 쓰지 않는다(이 저장소의 기존 컨벤션).
- **비회원 발신·탈퇴 발신자 처리**: `senderType == GUEST`인 Stamp는 `senderId`가 `null`이라 발신자를 조회할 수 없다. 발신자가 회원이었다가 탈퇴한 경우도 `MemberRepository`의 `deletedAt IS NULL` 조회 조건에 걸려 같은 결과(조회 실패 → `null`)가 된다 — 별도 분기 없이 기존 배치 조회 로직만으로 두 경우 모두 처리된다. C-1/C-2 응답의 `senderNickname`은 이 경우 항상 `null`이다(결정 사항 참고, 뷰어 마스킹과 무관한 별개 규칙).
- 상자 조회(C-1)는 `receiverId = :me AND deletedAt IS NULL`로만 필터링해, 보낸 도장이 섞이지 않게 한다(결정 사항 참고). 페이지 크기는 격자 20칸(5×4)과 맞춰 20으로 고정하고, 오래된 도장부터 채워지도록 생성시각 오름차순으로 정렬한다(제안).
- 배지(C-5)는 5개 지표를 각각 집계한다: 친구 수(`FriendshipRepository`의 `member_id` 건수), 보낸/받은 Stamp 수(`Stamp`의 `senderId`/`receiverId` 건수), 주고받기 합산(보낸+받은), 출석 횟수(`attendance` 건수). 집계는 매 요청마다 계산하며(회원당 건수가 크지 않을 것으로 예상), 느려지면 추후 캐시를 검토한다(지금은 과도한 최적화를 하지 않는다).
- 친구별 교환 집계(C-4)는 `friendship`으로 친구 목록을 얻은 뒤, 그 친구들과의 `Stamp`를 `(senderId, receiverId)` 양방향으로 조회해 상대별로 합산한다. 친구 수가 많지 않을 것으로 예상되어 N+1을 피하는 수준(IN 조회)으로만 최적화한다.
- 많이 받은 칭찬(C-3)은 키워드가 `Stamp`에 직접 없고 `StampKeywordEntity`(`stampId`, `keyword`)에 조인으로 있으므로, `receiverId = :me`인 Stamp의 `stampId` 집합으로 `StampKeywordEntity`를 조회해 키워드별 건수를 집계한다(2026-12-09 초안은 "Stamp.keywords" 직접 필드를 가정했으나 실제로는 조인 집계가 필요 — 이 Task(T-F32-01)에서 집계 쿼리를 새로 추가한다).
- 출석(C-6)은 `attendance` 테이블에 `(member_id, attended_date)` 유니크 제약을 둬서, 이미 오늘 체크인했으면 그냥 204만 반환하고 중복 insert를 하지 않는다(friends의 친구 추가 멱등 처리와 같은 패턴).

## 프론트엔드 범위

- web: 칭찬판 메인(상자 격자, 알림 배너 빈 슬롯, 가로 스와이프 판 전환), 도장 상세 카드(격자 아래 펼침, 강조/흐림), 배지 컬렉션(메인 6개 그리드 + 전체보기 3열 화면 + 상세 모달), 많이 받은 칭찬 리스트, 주고받은 토마토 리스트, 배지 공유 바텀시트, 앱 부트스트랩 시 출석 체크인 호출
- mobile: 없음(웹뷰 화면). 다만 배지 공유(F-35)의 "카카오톡/네이버/저장하기" 공유 자체는 네이티브 공유 기능이 필요할 수 있어, 웹 Web Share API로 되는지 먼저 시도하고 안 되면 네이티브 브리지가 필요한지 구현 시점에 다시 판단한다(지금은 과설계하지 않는다).

## 백엔드 범위

- 도메인/패키지: `domain/board`(상자·도장상세·많이받은칭찬·친구별교환·배지 조회), `domain/attendance`(체크인 신규), `domain/friend`(기존 `FriendshipRepository` 재사용, 변경 없음), `domain/stamp`(send-stamp Plan 소유, 구현됨 — 이 Plan은 조회 메서드만 필요시 추가)

## 데이터 모델 변경 (승인 필요)

| 대상 | 변경 | 비고 |
|---|---|---|
| `attendance` 테이블 | 신규: id, member_id, attended_date(DATE) + BaseEntity 컬럼 | 제안. `(member_id, attended_date)` 유니크. 출석(F-31)의 유일한 신규 저장소 — 다른 4개 지표는 기존 테이블 집계로 충분 |

## API 계약

| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | GET | /api/boards/me/stamps?page&size | 필요 | 쿼리 `page`(기본 0), `size`(기본 20, 격자 20칸과 일치) | 200 `PageResponse<{ id, senderNickname, read, createdAt }>`(`read`는 `readAt != null`. `senderNickname`은 비회원 발신이거나 발신자가 탈퇴했으면 `null`) | - | F-30 | 확정 |
| C-2 | GET | /api/boards/me/stamps/{stampId} | 필요 | - | 200 `{ id, senderNickname, keywords, message, createdAt }`(`senderNickname`은 비회원 발신이거나 발신자가 탈퇴했으면 `null`. `keywords`는 빈 배열 `[]`, `message`는 `null`일 수 있음 — 단 둘 다 비는 경우는 없음) | `STAMP_NOT_FOUND`(404): 존재하지 않거나 내가 받은 도장이 아님(구분 없이 통일) | F-34 | 확정 |
| C-3 | GET | /api/boards/me/top-keywords?limit | 필요 | 쿼리 `limit`(기본 5) | 200 `[{ keyword, count }]` | - | F-32 | 확정 |
| C-4 | GET | /api/boards/me/friends | 필요 | - | 200 `[{ friendId, nickname, profileImageUrl, exchangeCount }]`(보낸+받은 합산, 내림차순. `profileImageUrl`은 Figma상 행마다 아바타가 있어 유지 — "결정 사항" 참고) | - | F-33 | 확정 |
| C-5 | GET | /api/badges/me | 필요 | - | 200 `[{ badgeType, acquired }]`(`badgeType`은 지표+임계값을 담은 enum 식별자, 이름·이미지는 FE 정적 자산) | - | F-31 | 확정 |
| C-6 | POST | /api/attendance/check-in | 필요 | - | 204(오늘 이미 체크인했으면 그대로 204, 멱등) | - | F-31 | 확정 |

- 공통: 응답 상태코드와 오류 형식은 backend/CLAUDE.md의 "API 응답 표준"을 따른다 (`{ name, message }`). `PageResponse<T>`는 `global/common/response/PageResponse.java`를 재사용한다.
- 새 필드·경로·`attendance` 테이블은 모두 Spec에 없는 설계(제안)이므로 승인 대상이다. 보류 행은 없다.
- Swagger에 `/api/boards*`, `/api/badges*`, `/api/attendance*` 경로가 전혀 없음을 재확인했다(2026-12-23 재조회) — 표 초안 그대로 둔다.

## 구현 순서와 의존성

1. API 계약 표 승인 (`확정` 행: C-1~C-6), 데이터 모델(`attendance`) 승인
2. 공통 준비 `T-F30-00`
3. BE Task들(실제 `Stamp`/`StampKeyword` 구현 기준) ∥ FE Task들(MSW 목, MSW는 MEO-38로 이미 설치됨)
4. 실서버 연동 확인 `T-F30-99`

## 테스트 전략

- BE: `BoardService`(C-1~C-5)·`AttendanceService`(C-6) 단위 테스트 — 상자 조회(receiverId 필터, 페이지네이션, read 플래그), 도장 상세(소유자 아니면 404), 상위 키워드 집계, 친구별 교환 합산, 배지 5지표 집계·임계값 비교, 출석 체크인 멱등(하루 1회)
- FE-web: 컴포넌트·훅(Vitest + RTL) — 상자 그리드 렌더(읍음 색상), 도장 상세 펼침/강조, 배지 그리드(잠금 타일), 배지 상세 모달, 상위 키워드·친구별 리스트. E2E(Playwright) — 메인→도장탭→상세, 메인→배지 전체보기→상세→공유
- FE-mobile: 해당 없음(웹뷰 화면)
- 사람이 확인할 AC: 가로 스와이프 판 전환(E2E 터치 시뮬레이션이 까다로워 수동 확인 권장), F-35 네이티브 공유 시트(모바일 E2E 도구(Maestro) 미설치)

## Tasks

| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F30-00 | 웹 공통 준비: board 쿼리 키·엔드포인트 상수, Zod 스키마, 칭찬판 메인 화면 틀 | FE-web | F-30~F-35 | frontend/apps/web/src/components/features/board/** | 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types | MEO-156 |
| T-F30-01 | 칭찬판 상자 목록 조회 API(C-1), 페이지네이션 Repository 메서드 추가 | BE | F-30 | backend/src/main/java/com/meotto/api/domain/board/**, backend/src/main/java/com/meotto/api/domain/stamp/domain/repository/StampRepository.java(조회 메서드 추가) | - | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-157 |
| T-F30-02 | 칭찬판 메인 화면(상자 격자, 읍음 색상, 알림배너 빈 슬롯, 가로 스와이프 판 전환과 판 위치 점 표시, 우측 상단 `⋯` 버튼에 계정관리 시트(`AccountManageSheet`) 연결) | FE-web | F-30 AC | frontend/apps/web/src/components/features/board/**, frontend/apps/web/src/app/(protected)/my/page.tsx | T-F30-00, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test. 수동 확인: 스와이프(MSW 목) | MEO-162 |
| T-F31-01 | 배지 목록 API(C-5)와 출석 체크인 API(C-6) (스키마 승인 필요: `attendance` 테이블) | BE | F-31 | backend/src/main/java/com/meotto/api/domain/board/**, backend/src/main/java/com/meotto/api/domain/attendance/** | 데이터 모델 승인 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-158 |
| T-F31-02 | 배지 컬렉션 화면(메인 6개 그리드, 전체보기 3열, 잠금 타일, 상세 모달) | FE-web | F-31 | frontend/apps/web/src/components/features/board/** | T-F30-00, 계약 C-5 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-163 |
| T-F31-03 | 앱 부트스트랩 시 출석 체크인 1회 호출 | FE-web | F-31 | frontend/apps/web/src/app/(protected)/layout.tsx, frontend/apps/web/src/components/features/board/**, frontend/apps/web/src/mocks/handlers/board.ts | T-F30-00, 계약 C-6 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-164 |
| T-F32-01 | 많이 받은 칭찬 API(C-3), `StampKeywordEntity` 조인 집계 쿼리 추가 | BE | F-32 | backend/src/main/java/com/meotto/api/domain/board/** | - | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-159 |
| T-F32-02 | 많이 받은 칭찬 리스트 화면 | FE-web | F-32 | frontend/apps/web/src/components/features/board/** | T-F30-00, 계약 C-3 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-165 |
| T-F33-01 | 친구별 주고받은 토마토 API(C-4), 양방향 집계 Repository 메서드 추가 | BE | F-33 | backend/src/main/java/com/meotto/api/domain/board/** | friends `FriendshipRepository`(구현됨) | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-160 |
| T-F33-02 | 주고받은 토마토 리스트 화면(메인 화면 내 전체 친구 목록, 전체보기 화면·상위 N 제한 없이 스크롤로 전부 노출) | FE-web | F-33 | frontend/apps/web/src/components/features/board/** | T-F30-00, 계약 C-4 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목(친구 다수일 때 스크롤) | MEO-166 |
| T-F34-01 | 도장 상세 조회 API(C-2), 비회원·탈퇴 발신자 `senderNickname: null` 처리(배치 조회 미스로 자동 처리) | BE | F-34 | backend/src/main/java/com/meotto/api/domain/board/** | - | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-161 |
| T-F34-02 | 도장 상세 카드(강조/흐림, 격자 아래 펼치기, 키워드 0개·메시지 없음 시 해당 영역 숨김) | FE-web | F-34 AC | frontend/apps/web/src/components/features/board/** | T-F30-00, T-F30-02, 계약 C-2 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test(빈 키워드·빈 메시지 각각 렌더링). 수동 확인: MSW 목 | MEO-167 |
| T-F35-01 | 배지 공유 바텀시트(카카오톡/네이버/저장하기/더보기) | FE-web | F-35 | frontend/apps/web/src/components/features/board/** | T-F31-02 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: 네이티브 공유는 실기기(모바일 E2E 도구(Maestro) 미설치) | MEO-168 |
| T-F30-99 | 실서버 연동 확인 | FE-web | F-30~F-35 | - | T-F30-01, T-F31-01, T-F32-01, T-F33-01, T-F34-01 | 수동 확인: `NEXT_PUBLIC_API_MOCKING` 끄고 상자·배지·많이받은칭찬·주고받은토마토·상세 흐름. 목으로만 본 AC는 "실서버 연동 미검증" | MEO-169 |

AC 연결: "상자 속 전체 토마토 수 = 받은 도장 전체 개수" → T-F30-01, T-F30-02. "읍음 파란/읍 빨간" → T-F30-01, T-F30-02. "F-13 확인 시 파란→빨간 전환" → T-F30-01(`Stamp.readAt`을 그대로 조회), home의 `T-F13-01`(MEO-146, 구현됨)이 실제 갱신을 담당. "격자 20칸·다음판·가로스와이프" → T-F30-02. "도장 탭 시 강조·상세카드" → T-F34-01, T-F34-02. "배지 획득 조건 5지표" → T-F31-01, T-F31-02. "내 칭찬판에는 받은 도장만 노출" → T-F30-01, T-F34-01. "비회원 발신이면 From 이름표 없음"(탈퇴 회원 포함) → T-F34-01. "키워드 0개·메시지 없음 시 해당 영역 숨김" → T-F34-01(계약), T-F34-02(렌더링). 연결되지 않은 AC 없음.

## 보류 질문

- **[해소, 2026-12-31]** 상세 카드(F-34)를 닫는 방법: 같은 도장을 다시 탭하면 닫히고, 다른 도장을 탭하면 그 도장으로 전환되며, 바깥 영역 탭은 처리하지 않는다. T-F34-02(MEO-167)에 반영했고 Spec `my-board.md` F-34·AC에도 적었다.
- **[비차단, PR #232 리뷰 반영]** F-34 도장 상세 카드의 비회원 발신 표시 문구: PR #230에서 home의 F-13 편지 카드는 비회원 발신이면 이름 자리에 `From 익명의 토마토`(데이터는 그대로 `senderNickname: null`, FE 표시만 문구로 대체)를 보여주도록 바뀌는 중이다. F-34도 같은 From 카드라 이 문구에 맞출지, my-board는 이름표를 비워 두는 지금 방식(`null` → 빈칸)을 유지할지 아직 안 정했다. PR #230이 정리되면 그 결론을 따라 이 Plan과 Spec을 맞춘다(BE 응답은 어느 쪽이든 `null` 그대로라 API 계약 변경은 없다).
- **[비차단, PR #232 리뷰 반영]** PR #230에서 home의 F-13 `확인`이 "새 편지 전부 읽음"이 아니라 "화면에 보인 편지만 읽음"으로 바뀌는 중이다(이미 home.md Plan의 C-3 설계 자체는 "요청 id만 읽음 처리"로 그렇게 돼 있었지만, Spec 문구가 아직 안 맞음). `docs/specs/my-board.md` AC("홈 새 편지 확인(F-13)에서 확인을 누르면 새 편지가 전부 읽음 처리되어...")도 같은 문구를 쓰고 있어, PR #230이 머지되면 home.md Spec과 함께 이 문장도 맞춰야 한다. my-board는 `Stamp.readAt` 결과만 그대로 읽으므로 동작 자체는 바뀌지 않고 Spec 문구만 정정 대상이다.
- **탈퇴 발신자 도장의 소프트 삭제 cascade 미구현(비차단, PR #232 리뷰 반영)**: `mypage-settings.md`가 확정한 "탈퇴 시 보낸/받은 도장도 소프트 삭제" 정책이 stamp 도메인이 생긴 지금도 구현 담당 Plan/Task가 없다(위 "결정 사항" 참고). 이 Plan은 구현하지 않고 현재 동작(도장은 남고 이름표만 빈칸)을 그대로 받아들인다 — 누군가 이 cascade를 맡게 되면 my-board의 `deletedAt` 필터 덕에 별도 변경 없이 자동으로 반영된다.
