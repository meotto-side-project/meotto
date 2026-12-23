# Plan: 홈

- Spec: docs/specs/home.md
- F-ID: F-10 ~ F-14, F-16
- 상태: approved
- 선행 Plan: `send-stamp`(F-20~F-24, `Stamp` Entity) 하드 / `mypage-settings`(F-42 `boardPublic` 필드, F-43은 이 Plan 범위 밖) 하드 / `friends`(F-53, 친구 칭찬판 이동 목적지) 하드 / `auth-onboarding`(F-03 로그인, F-04 ShareLink, `T-F04-03` 앱 설치 감지는 보류) 하드 / `my-board`(F-30, F-16 회원 분기 목적지) 소프트
- Linear 상위 이슈: FE MEO-140, BE MEO-141

## 선행 Plan과 가정

| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| send-stamp (F-20~F-24, `Stamp` Entity) | 하드 | approved, 대부분 구현됨(`domain/stamp`) | 이 Plan은 `Stamp(id, senderId(nullable), senderType(MEMBER/GUEST), receiverId, message, keywords, readAt, createdAt)`를 그대로 조회·갱신한다. `readAt`은 send-stamp가 컬럼만 만들어두고 채우는 로직은 이 Plan(F-13)이 구현한다(`docs/plans/send-stamp.md:82` 참고) |
| mypage-settings (F-42 `boardPublic`) | 하드 | approved, 구현됨 | `Member.boardPublic` 필드를 읽어 C-4(비회원 홈)의 이름표 마스킹에 쓴다. `F-43`(`sentPraiseVisibility`)은 Spec상 "받는 사람의 친구"에게만 적용되고 비회원에게는 적용되지 않아(`docs/specs/mypage-settings.md:26`) 이 Plan은 F-43을 구현하지 않는다(2026-12-16 정정, 아래 "결정 사항" 참고). mypage-settings Plan의 `T-F43-02`(F-43 친구 뷰 마스킹)는 여전히 미배정 상태로 남는다 |
| friends (F-53, 친구 칭찬판 최소 shell) | 하드 | approved, 구현됨 | F-13의 "보낸 사람 이름 탭 → 친구 칭찬판 이동"은 friends가 이미 만든 라우트로 이동만 시킨다. 새 BE 작업 없음 |
| auth-onboarding (F-03 로그인 화면, F-04 `ShareLink`) | 하드 | approved, 구현됨 | F-16 비회원 분기의 로그인 이동, 비회원 홈의 토큰 해석(`ShareLinkRepository`)을 그대로 쓴다. `T-F04-03`(앱 설치 감지 방식)은 auth-onboarding Plan에서 여전히 보류 상태 — 이 Plan은 그 Task를 그대로 선행으로 참조하고, 풀리기 전까지 "앱스토어/인앱로그인 분기"는 가정(선택지 B, 임시로 항상 앱스토어로 이동)으로 둔다 |
| my-board (F-30, `내 칭찬판`) | 소프트(2026-12-15 정정, PR #193 리뷰 반영) | draft(미승인, Plan은 존재) | F-16 회원 분기("확인 시 내 칭찬판으로 이동")는 my-board의 라우트로 이동만 시키고 그 화면의 API·데이터를 쓰지 않는다. 원래 하드로 뒀더니 my-board Plan도 home(F-13 읽음 처리)을 하드로 참조하고 있어 서로를 기다리는 순환이 생겼다 — 단순 라우팅 목적지 참조는 소프트로 충분해서 내렸다 |

## 결정 사항

- **F-42 마스킹의 구현 주체**(2026-12-12 확정, 2026-12-16 범위 축소): mypage-settings Plan이 `T-F43-02`로 보류해뒀던 "이름표·내용 마스킹 서비스" 중 **F-42(`boardPublic`) 부분만** 이 Plan이 직접 만든다(home이 F-42의 첫 실사용처이기 때문). F-43은 아래에서 보듯 이 Plan 범위 밖이라 `T-F43-02`를 대체하지 않는다(처음엔 전체 대체로 잘못 적었다가 정정함).
- **F-43은 C-4(비회원 홈)에 적용하지 않는다**(2026-12-16 정정, PR #193 CodeRabbit 리뷰 Major #2 반영 — 이전 "모든 뷰어에게 F-42/F-43 동일 적용"은 틀린 설계였다): `docs/specs/mypage-settings.md:26`에 "이 설정(F-43)은 상대(받는 사람)의 친구들에게만 적용된다 — 받는 사람 본인, 받는 사람과 친구가 아닌 회원, **비회원(공유 링크)에게는 이 설정과 무관하게 항상 전체 공개다**"라고 명시돼 있다. 즉 C-4의 뷰어(공유 링크로 들어온 비회원)에게는 F-43(`PRIVATE`/`NAME_ONLY`)이 전혀 발동하지 않고, 보낸 사람 이름·메시지가 항상 그대로 보인다. C-4에 적용되는 마스킹은 **F-42(`boardPublic`)와 비회원 발신 표시뿐**이다.
- **F-43(친구 뷰) 마스킹은 이 Plan의 범위 밖**(2026-12-16 확정, PR #193 CodeRabbit 리뷰 Major #2 반영): F-43이 실제로 적용되는 "받는 사람의 친구가 내 칭찬판을 보는" 경우는 `friends.md` F-53(친구 칭찬판)과 my-board F-34(도장 상세, 타인 열람 시)의 몫이다. 두 화면 모두 현재는 최소 shell/본인 전용이라(`friends.md` Plan "F-53은 최소 shell만", my-board Plan은 본인 조회만 가정) F-43을 적용할 실제 화면이 아직 없다 — my-board/friends Plan이 F-53/F-34에 "타인이 보는 내용"을 채워 넣을 때 함께 구현해야 한다. `mypage-settings`의 `T-F43-02`는 이 몫(F-43, 친구 뷰)만 남기고 계속 미배정 상태로 둔다(아래 "선행 Plan과 가정" 참고, home의 `T-F16-01`은 F-42만 구현한다).
- **비회원 홈에 로그인한 회원이 접근하는 경우는 없음**(2026-12-15 Spec 충돌 정정): `home.md` Spec이 "회원이 접속해도 비회원 홈이 그대로 보인다"고 잘못 적혀 있어 send-stamp Spec의 F-23 AC("회원은 확인 시 회원 홈, 비회원은 비회원 홈으로 이동")와 충돌했다. send-stamp 쪽 규칙(완료 시점의 로그인 상태로 라우팅을 가름)이 맞는 것으로 확정해 `home.md` Spec을 정정했다(PR #193 리뷰 반영). 로그인한 회원이 공유 링크로 들어와 도장을 보내도 본인 홈(F-10/F-11/F-12)으로 가지, "비회원 홈"(타인의 박스 보기)으로 가지 않는다 — 이 Plan은 비회원 홈 API(C-4)를 완전한 비인증 전용으로만 설계한다.
- **이름표 마스킹 표기는 빈 이름(`null`)이지 `누군가`가 아님**(2026-12-15 정정, PR #193 리뷰 반영): `누군가`는 notifications Spec의 **알림 문구**(예: "누군가님이 보낸 새 토마토가 도착했어요")에서만 쓰는 고정 문구다. home의 이름표(선반·편지 카드의 `displayName`)는 비회원 발신이든 `boardPublic` Off든 전부 빈 이름(`null`)으로 표시한다. F-13 "From"의 데이터(`displayName`)도 동일하게 `null`로 둔다. 다만 F-13 카드 화면은 `null`이면 이름 자리에 `익명의 토마토`를 표시한다(2026-12-23 변경, FE 표시 문구이며 API 계약은 그대로).
- **월 경계 타임존**: `my-board`의 출석(attendance)과 동일하게 Asia/Seoul 기준으로 "이번 달"을 계산한다(제안).
- **home과 my-board의 조회 범위 분리**(제안): home(F-10)의 "이번 달 토마토 박스"와 my-board(F-30)의 "전체 상자"는 같은 `Stamp` 데이터를 다른 범위로 보는 별개의 화면이다. API도 분리한다 — home은 `domain/home`에 자신의 조회 전용 API를 새로 만들고, my-board의 `domain/board` API(아직 미구현)를 재사용하지 않는다. 두 도메인 다 `Stamp`를 직접 조회할 뿐 서로를 호출하지 않는다.

## 기술 설계

### 신규 도메인 `domain/home` (조회 전용 + 읽음 처리)

- `domain/home`은 `Stamp`를 직접 조회·갱신한다(이 저장소 컨벤션상 서비스 간에도 다른 도메인의 Repository를 직접 주입해 쓰는 것이 일반적 — `FriendService`가 `MemberRepository`를 직접 쓰는 것과 같은 패턴). 새 테이블은 없다.
- `StampEntity`에 `markAsRead()` 메서드를 추가한다(`BaseEntity.softDelete()`와 같은 패턴의 단순 mutator, `readAt`이 이미 null이 아니면 아무 것도 하지 않음 — 멱등). 이건 스키마 변경이 아니라 기존 엔티티에 메서드 하나 추가하는 것이라 "데이터 모델 변경" 승인 대상이 아니다.
- **읽음 처리 경쟁 조건 방지**(2026-12-15, PR #193 리뷰 반영): C-3을 "현재 안 읽은 것 전부"가 아니라 **C-2가 응답한 `id` 목록만** 읽음 처리하도록 설계한다. C-2 조회와 C-3 호출 사이에 새 편지가 도착해도, 그 편지의 `id`는 C-3 요청에 없으므로 화면에 보여주지 않은 채로 읽음 처리되는 일이 없다. 요청에 없는 `id`, 남의 것인 `id`, 이미 읽은 `id`는 조용히 무시한다(멱등).
- **비회원 발신 표시(`displayName: null`)는 뷰어와 무관하게 항상 적용**된다: `senderType == GUEST`인 도장은 애초에 이름 자체가 없으므로(F-42/F-43 마스킹과 다른 별개 규칙), 받는 사람 본인이 봐도(C-1, C-2) 타인이 봐도(C-4) 똑같이 `null`이다.
- **F-42 뷰어 마스킹은 "받는 사람 본인이 아닌 뷰어"에게 적용**되고, 이 Plan의 API 중에는 **C-4(비회원 홈)만 해당**한다(C-1·C-2는 받는 사람 본인이 자기 것을 보는 API라 이 마스킹이 아예 발동하지 않는다): 받는 사람이 `boardPublic == false`면 `displayName: null`. 그 외(기본)는 보낸 사람 닉네임 그대로.
- **F-43(`PRIVATE`/`NAME_ONLY`)은 C-4에 적용하지 않는다**(2026-12-16 정정, PR #193 CodeRabbit 리뷰 Major #2 반영): Spec(`docs/specs/mypage-settings.md:26`)이 F-43은 "받는 사람의 친구"에게만 적용되고 비회원에게는 무조건 전체 공개라고 명시했다. C-4의 뷰어는 항상 비회원(공유 링크로 들어온 사람)이므로 F-43을 조회·적용하지 않는다. `sentPraiseVisibility`는 이 Plan 어디에서도 읽지 않는다. `NAME_ONLY`의 메시지 숨김이 실제로 쓰일 화면(친구가 보는 칭찬판)은 `friends` F-53/my-board F-34의 몫이며, 그 화면들이 아직 "타인이 보는 내용"을 구현하지 않아 현재는 적용할 자리가 없다 — 이 Plan은 구현하지 않는다.
- 비회원 홈(C-4)은 `ShareLinkRepository.findByTokenAndDeletedAtIsNull(token)`으로 받는 사람을 해석한다(send-stamp의 `resolveReceiverByShareLink`와 같은 패턴, 서비스 재사용은 하지 않고 같은 패턴만 따름 — `ShareLinkService.resolve()`가 있지만 반환 타입이 이 쓰임에 맞지 않아 Repository만 재사용한다).

## 프론트엔드 범위

- web: 회원 홈 3상태(F-10 선반+이름표+배지, F-11 빈 선반, F-12 새편지 봉투), F-13 편지 캐러셀(좌우 스와이프, 페이지 도트, `확인`/뒤로가기), F-14 `+` 버튼(send-stamp F-20 라우트로 이동, 이미 구현된 라우트 재사용), F-16 비회원 홈(단일 버튼 + 로그인/앱스토어/내 칭찬판 분기). 신규 컴포넌트(선반/클립배지, 이름표 `------` 포함, 편지 봉투, New N 배지, 캐러셀+도트, 편지 카드)는 design-system에 없어 새로 만든다.
- mobile: F-16의 "앱 설치 여부에 따른 앱스토어/인앱로그인 분기" 자체는 auth-onboarding `T-F04-03` 소유(참조만, 이 Plan에 Task 없음). 이 Plan은 그 Task가 풀리기 전까지 웹에서 항상 앱스토어 링크로 보내는 임시 동작으로 둔다.

## 백엔드 범위

- 신규 도메인 `domain/home`: `HomeService`, `HomeController`, `HomeErrorCode`. 조회·갱신 대상 Entity는 `domain/stamp`의 `StampEntity`를 그대로 쓴다(FK는 `Long` ID만).
- `domain/stamp`에 `StampEntity.markAsRead()` 메서드 추가, `StampRepository`에 조회 메서드(이번 달 범위, 읽음 여부별) 추가.
- `SecurityConfig`에 `GET /api/home/guest`의 비인증 허용 규칙 추가(send-stamp의 `POST /api/stamps` permitAll과 같은 패턴).

## 데이터 모델 변경 (승인 필요)

없음. (`StampEntity.markAsRead()`는 메서드 추가일 뿐 스키마 변경이 아니다.)

## API 계약

| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | GET | /api/home | 필요 | - | 200 `{ newLetterCount: number, month: number, stampCount: number, shelves: [{ id, displayName, read, createdAt }] }` (본인 조회라 마스킹 없음, `displayName`은 비회원 발신이면 `null`. FE는 `newLetterCount > 0`으로 새 편지 여부를 판단한다) | - | F-10, F-11, F-12 | 확정 |
| C-2 | GET | /api/home/new-letters | 필요 | - | 200 `[{ id, senderId, displayName, keywords, message, createdAt }]` (`readAt == null`인 것만, 생성시각 오름차순. 본인 조회라 마스킹 없음, `displayName`은 비회원 발신이면 `null`. `senderId`는 회원 발신이면 `Stamp.senderId`, 비회원 발신이면 `null` — 이름 탭 시 `friends` F-53(`GET /api/friends/{memberId}`)로 이동하는 데 필요) | - | F-13 | 확정 |
| C-3 | POST | /api/home/new-letters/read | 필요 | `{ ids: number[] }`(C-2 응답 중 읽음 처리할 편지 `id` 목록. FE-web은 `확인`마다 지금까지 화면에 보인 편지 중 아직 처리 안 된 것만 보낸다) | 204(요청에 없는 `id`나 이미 읽은 `id`는 조용히 무시, 멱등) | - | F-13 | 확정 |
| C-4 | GET | /api/home/guest?token= | 없음(비회원) | 쿼리 `token` | 200 `{ receiverNickname, month, stampCount, shelves: [{ id, displayName, read, createdAt }] }`(F-42·비회원발신만 마스킹, F-43은 Spec상 비회원에게 미적용이라 반영 안 함. `displayName`은 `null`(boardPublic Off 또는 비회원 발신) \| 실제 닉네임) | `SHARE_LINK_NOT_FOUND`(404)/`SHARE_LINK_INVALID`(410, 기존 `ShareLinkErrorCode` 재사용) | F-16 | 확정 |

- 공통: 응답 상태코드와 오류 형식은 `backend/CLAUDE.md`의 "API 응답 표준"을 따른다 (`{ name, message }`). 프로필 이미지 필드는 두지 않는다(Figma가 프로필 이미지를 쓰지 않는다는 my-board PR 리뷰 결론과 일관).
- Swagger 선조회 결과: `/api/home*` 경로 없음(미구현 확인됨, 2026-12-12). 이 표가 기준이다.

## 구현 순서와 의존성

1. API 계약 표 승인 (C-1~C-4)
2. 공통 준비 Task (`T-F10-00`)
3. BE Task들(`T-F10-01`, `T-F13-01`, `T-F16-01`) ∥ FE Task들(`T-F10-02`, `T-F13-02`, `T-F16-02`, MSW 목 — `T-F01-98`/MEO-49 선행)
4. 실서버 연동 확인 Task (`T-F10-99`, BE 완료 후)

## 테스트 전략

- BE: `HomeService` 단위 테스트 — 홈 상태 조회(새 편지 개수, 이번 달 범위, 본인 조회는 F-42 마스킹 미발동), 새 편지 목록(`senderId` 포함 여부, 비회원 발신은 `senderId: null`)·읽음 처리(요청 `id` 목록만 처리되는지, **조회~처리 사이에 도착한 편지는 다음 `GET /api/home` 조회에서 `newLetterCount`에 그대로 남아 F-12 상태가 유지되는지**, 멱등), 비회원 발신 표시(본인·타인 조회 모두 `null`), 비회원 홈(C-4)의 F-42만 마스킹되고 F-43은 전혀 반영 안 됨(sentPraiseVisibility가 PRIVATE인 발신자도 C-4에서는 이름이 그대로 보임을 검증), 공유 토큰 무효/만료 에러.
- FE-web: 컴포넌트·훅(Vitest+RTL) — 홈 3상태 분기, 선반 이름표 마스킹 렌더링, 캐러셀 좌우 스와이프, New N 배지 계산. E2E(Playwright) — 메인→+버튼→send-stamp 진입, 메인→편지 확인→읽음 처리, 비회원 홈 진입(공유 링크 목 기준).
- FE-mobile: 해당 없음(F-16의 네이티브 분기는 auth-onboarding 범위).
- 자동 검증이 불가능해 사람이 확인할 AC: F-16 "앱 설치 여부에 따른 실제 앱스토어/인앱로그인 분기"(auth-onboarding `T-F04-03` 보류 — 그 전까지 "미검증"), F-13 실제 좌우 스와이프 제스처(모바일 실기기 권장).

## Tasks

| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F10-00 | 웹 공통 준비: home 쿼리 키·엔드포인트 상수, Zod 스키마, 홈 라우트 틀 | FE-web | F-10~F-14, F-16 | frontend/apps/web/src/components/features/home/**, frontend/apps/web/src/app/(protected)/page.tsx | 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types | MEO-142 |
| T-F10-01 | 홈 상태 조회 API(C-1): 이번 달 범위 조회, 새 편지 개수, 본인 조회 마스킹 없음 | BE | F-10, F-11, F-12 | backend/src/main/java/com/meotto/api/domain/home/**, backend/src/main/java/com/meotto/api/domain/stamp/domain/repository/StampRepository.java(조회 메서드 추가) | - | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-143 |
| T-F10-02 | 회원 홈 3상태 화면(선반, 이름표, `나의 ○월 토마토 N` 배지, 빈 상태, 새편지 봉투), `+` 버튼 라우팅 | FE-web | F-10, F-11, F-12 AC, F-14 | frontend/apps/web/src/components/features/home/**, frontend/apps/web/src/app/(protected)/page.tsx | T-F10-00, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test. 수동 확인: MSW 목 | MEO-145 |
| T-F13-01 | 새 편지 조회·읽음 처리 API(C-2, C-3: 요청 `id` 목록만 읽음 처리해 경쟁 조건 방지), `StampEntity.markAsRead()` 추가 | BE | F-13 AC | backend/src/main/java/com/meotto/api/domain/home/**, backend/src/main/java/com/meotto/api/domain/stamp/domain/entity/StampEntity.java | T-F10-01 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-146 |
| T-F13-02 | 편지 캐러셀 화면(좌우 스와이프, 페이지 도트, 편지 카드, `확인` 시 지금까지 화면에 보인 편지 중 아직 읽음 처리 안 된 `id`를 C-3에 전달해 읽음 처리하고 다음 카드로 이동, 마지막 편지면 읽음 처리 후 홈 복귀, 한 번도 보이지 않은 편지와 뒤로가기는 미처리), 이름 탭 시 `senderId`로 friends F-53 이동(`senderId`가 `null`인 비회원 발신 편지는 `From 익명의 토마토`로 표시하고 탭 동작 없음) | FE-web | F-13 AC | frontend/apps/web/src/components/features/home/** | T-F10-00, 계약 C-2·C-3 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 + 실기기(스와이프 제스처) | MEO-147 |
| T-F16-01 | 비회원 홈 조회 API(C-4): 공유 토큰 해석, F-42·비회원발신 마스킹(F-43은 Spec상 비회원 미적용이라 구현 안 함), `SecurityConfig` permitAll | BE | F-16 AC | backend/src/main/java/com/meotto/api/domain/home/**, backend/src/main/java/com/meotto/api/global/security/config/** | - | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-144 |
| T-F16-02 | 비회원 홈 화면(받는 사람 박스 + `내 칭찬판 만들기`), 회원이면 my-board 라우트로 이동. 비회원의 앱 설치 여부 분기는 `auth-onboarding T-F04-03`이 아직 보류 상태라 이 Plan이 새로 정하지 않고, 그 Task가 확정될 때까지는 임시로 앱스토어 링크 하나로만 보낸다(이 Plan이 만든 가정이 아니라 이미 다른 Plan에 등록된 보류 질문을 그대로 상속) | FE-web | F-16 AC | frontend/apps/web/src/app/(public)/**, frontend/apps/web/src/components/features/home/** | T-F10-00, 계약 C-4 확정, 가정: auth-onboarding `T-F04-03`(보류: 앱 설치 감지 방식) | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-148 |
| T-F10-99 | 실서버 연동 확인 | FE-web | F-10~F-14, F-16 | - | T-F10-01, T-F13-01, T-F16-01 | 수동 확인: `NEXT_PUBLIC_API_MOCKING` 끄고 홈 3상태→편지확인→읽음처리, 비회원 홈 흐름. 목으로만 본 AC는 "실서버 연동 미검증" | MEO-149 |

AC 연결: "새 편지는 받은 달과 무관" → T-F10-01, T-F13-01. "상태 분기(F-10/F-11/F-12)" → T-F10-01, T-F10-02. "F-13 스와이프·확인 시 본 편지 읽음 후 다음 카드(마지막은 홈)·건너뛴 편지와 뒤로가기 미처리" → T-F13-01, T-F13-02. "이름 탭→친구 칭찬판" → T-F13-02(friends F-53 라우트). "선반 한줄 3개·3단 스크롤" → T-F10-02. "`나의 ○월 토마토 N` 배지" → T-F10-01, T-F10-02. "이름표 표시 규칙 전체 조합" → T-F10-01, T-F16-01. "회원 홈엔 탭바/+ 항상, 비회원 홈엔 없음" → T-F10-02, T-F16-02. "비회원 홈은 F-24 이후에만, 받는 사람 박스" → T-F16-01, T-F16-02. "내 칭찬판 만들기 분기" → T-F16-02(가정, auth-onboarding 보류 해소 후 재검증). 연결되지 않은 AC 없음.

## 보류 질문

- F-16 "앱 설치 여부에 따른 로그인/앱스토어 분기"는 `auth-onboarding` `T-F04-03`의 "앱 설치 감지 방식" 보류가 풀려야 완전히 구현된다. 그 전까지 `T-F16-02`는 항상 앱스토어로 보내는 가정으로 구현한다.
