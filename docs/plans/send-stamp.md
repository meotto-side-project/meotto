# Plan: 토마토(도장) 보내기

- Spec: docs/specs/send-stamp.md
- F-ID: F-20 ~ F-24
- 상태: approved
- 선행 Plan: `friends`(F-50, F-52) 하드 / `auth-onboarding`(F-04, ShareLink) 하드 / `home`(F-14, F-10~F-12) 소프트(가정으로 진행, 미작성) / `notifications`(F-60) 소프트(가정으로 진행, 미작성) / `mypage-settings`(F-42, F-43) 소프트
- Linear 상위 이슈: FE MEO-118, BE MEO-119

## 선행 Plan과 가정

| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| friends (F-50 검색, F-52 목록) | 하드 | approved, 구현됨 | F-20 친구 선택 바텀시트는 `GET /api/friends`, `GET /api/friends/search`(둘 다 구현됨, `FriendController`)를 그대로 쓴다. 새 BE 작업 없음 |
| auth-onboarding (F-04, `ShareLink`) | 하드 | approved, 구현됨 | F-24 비회원 진입의 받는 사람은 `GET /api/share-links/{token}` → `{ receiverId, receiverNickname }`(구현됨, `domain/sharelink`)로 해석한다. 이 Plan은 같은 토큰을 전송 API(C-1) 쪽에서 서버가 다시 검증하는 방식으로 쓴다 |
| home (F-14 `+` 버튼 진입, F-10~F-12 전송 후 이동) | 소프트 | approved(`home.md`). 문서 대조(2026-12-21)와 코드 대조(2026-12-30) 완료, T-F23-02 | **선택지 B(가정)로 진행.** 홈 `+` 버튼은 F-20(친구 선택)으로, 전송 완료 `확인`은 회원이면 홈 루트로, 비회원이면 비회원 홈 루트로 이동시키기만 한다고 가정한다. 실제 어떤 홈 상태(F-10/F-11/F-12)를 보여줄지는 home Plan의 책임이다. home Plan이 생기면 `T-F23-02`에서 재검증한다 **home `+` 연결 시 반드시 처리(T-F20-01 후속):** T-F20-01은 홈 `+`가 없어서 친구 선택 시트를 독립 라우트 `/send-stamp`(`app/(protected)/send-stamp/page.tsx`)로 구현했다. Spec F-20은 "홈 위에 뜨는 바텀시트"이므로, home Plan에서 `+` 버튼을 만들 때 시트를 홈 위에 띄우도록 연결하고 `/send-stamp` 라우트를 남길지 정해야 한다. `FriendSelectSheet`는 `open`, `onClose`를 props로 받아 홈에서 그대로 쓸 수 있고, 라우트용 `SendStampScreen`은 닫을 때 `router.back()`(이력 없으면 `/`)을 쓰므로 홈 연결 시 닫기 동작도 같이 정한다. 선택 후 `메시지 작성`은 `/send-stamp/message?friendId={id}`로 이동한다 **문서 대조 결과(2026-12-21, T-F23-02, `home.md` 기준):** (1) 회원 `확인` → 홈 루트 `/`(`app/(protected)/page.tsx`, `home.md` T-F10-00): 가정과 일치. 회원 홈의 F-10/F-11/F-12 분기는 홈 화면이 `GET /api/home`(C-1)으로 스스로 정하므로 send-stamp는 `/`로 이동만 하면 된다. 로그인한 회원이 공유 링크로 보내도 본인 홈으로 간다는 규칙도 `home.md` 결정 사항(2026-12-15)과 일치. (2) 홈 `+` → F-20: 홈 화면(`app/(protected)/page.tsx`)이 `FriendSelectSheet`를 `open`/`onClose`로 홈 위에 띄운다. Spec F-20의 "홈 위 바텀시트"와 일치하고 `/send-stamp` 라우트는 그대로 남아 있다. (3) 비회원 `확인` → 비회원 홈: `SEND_STAMP_ROUTES.guestHome(token)`과 `HOME_ROUTES.guestHome(token)`이 모두 `/send/{token}/done`으로 같고(`(public)/send/[token]/done/page.tsx`, `GET /api/home/guest?token=` 사용), 완료 화면 라우트 `/send-stamp/guest/{token}/complete/{id}`가 토큰을 그대로 넘긴다. **코드 대조 완료(2026-12-30, T-F23-02, T-F23-01 머지 후):** 회원 `확인`은 `HOME_ROUTES.home`(`/`)으로 `router.replace`한다. 세 항목 모두 가정과 일치하고 남은 불일치는 없다. 같은 값을 두 feature에서 따로 두는 상수는 주석으로 표시돼 있어 home 라우트가 바뀌면 함께 고쳐야 한다 |
| notifications (F-60 새 토마토 도착) | 소프트 | **미작성** | **선택지 B(가정)로 진행.** 전송 성공 시 알림 서비스를 호출하는 지점(인터페이스)만 BE에 두고, 실제 발송 로직·재시도·실패 처리는 notifications Plan의 책임으로 둔다. notifications Plan이 생기면 `T-F23-03`에서 재검증한다 |
| mypage-settings (F-42 `내 칭찬판 공개`, F-43 `보낸 칭찬 공개`) | 소프트 | approved, 구현됨 | 이 설정들은 Stamp를 **읽을 때** 적용되는 노출 규칙이라(`home.md`, `my-board.md`, `friends.md`가 적용 주체) 저장 시점인 이 Plan에는 영향이 없다. 별도 Task 없음 |
| friends (F-54, 친구 칭찬판에서 도장찍기 진입) | 역방향(이 Plan이 영향받음) | `docs/plans/friends.md` T-F54-01이 "받는 사람 프리셋 진입" 라우트를 가정으로 두고 있음 | 이 Plan은 "기술 설계 > 받는 사람 프리셋 진입"에서 그 라우트 형식을 정의한다. friends Plan의 T-F54-01은 이 Plan이 승인되면 그 형식으로 재검증해야 한다(이 Plan의 Task는 아님, friends Plan 쪽에 알림) |
| my-board (F-30~F-35, Stamp 소비) | 역방향(이 Plan이 영향받음) | `docs/plans/my-board.md`가 Stamp Entity 모양을 가정(`T-F30-03`에서 재검증 예정) | 이 Plan의 "데이터 모델 변경"에서 정의한 실제 `Stamp` 모델이 my-board의 가정을 대체한다(아래 "my-board 가정과의 차이" 참고) |

## 결정 사항

- 비회원이 보낸 도장의 "보낸 사람" 표시: 이름 입력 없이 받는 사람 화면의 이름표를 비워 보여준다. 알림 제목·본문의 표시명 자리는 고정 문구 `누군가`로 대체한다. (2026-12-12 확정, `docs/specs/send-stamp.md`·`home.md`·`notifications.md`에 반영됨)
- 비회원 발신 Stamp 구분 방식: `senderId`를 nullable로 바꾸는 것만으로 두지 않고, `senderType`(`MEMBER` / `GUEST`) enum을 별도로 둔다. 조회 코드에서 `senderId == null` 암묵 체크 대신 `senderType`으로 명시적으로 분기한다. (2026-12-12 확정)
- 공백만 입력한 메시지는 "메시지 없음"으로 본다(trim 후 길이 0 기준). 키워드가 없는 상태에서는 공백만 입력해도 전송 버튼이 비활성 상태를 유지한다. (2026-12-12 확정, `docs/specs/send-stamp.md`에 반영됨)
- 전달 완료 화면(T-F23-01)은 `/send-stamp/complete/{id}`(id는 C-1 응답)로 띄우고, 보낸 내용은 sessionStorage에 id별로 저장해 새로고침에도 유지한다. 내용이 없으면 홈으로, 뒤로가기는 막고 홈으로 보낸다. sessionStorage에 저장하지 못하면 완료 화면 대신 작성 화면에서 전달 토스트를 띄우고 1.5초 뒤 홈으로 replace한다(2026-12-30, #253 리뷰). 비회원은 `/send-stamp/guest/{token}/complete/{id}`로 띄우고 `확인`과 뒤로가기는 비회원 홈(`/send/{token}/done`)으로 보낸다(T-F24-02 #229 머지 후 같은 PR에서 연결). (2026-12-29 확정)
- 전달 완료 화면의 서버 단건 조회 API(C-2)가 확정됐다(2027-01-01). 회원은 쿠키 인증으로 `senderId` 본인 확인(친구 관계와 무관하게 허용), 비회원은 전송 시 발급되는 `viewKey`로 확인한다. 존재하지 않음/본인 아님/viewKey 불일치는 모두 같은 `STAMP_NOT_FOUND`(404)로 응답해 존재 여부가 드러나지 않는다(`BoardService.getStampDetail` 404 컨벤션과 동일). 받는 사람이 탈퇴했으면 `receiverNickname`은 고정 문구 `"탈퇴한 회원"`으로 대체한다(기존 코드엔 탈퇴 닉네임 대체 컨벤션이 없어 새로 도입, 문구는 조정 가능). C-1 응답에도 비회원 전송일 때만 값이 있는 `viewKey` 필드가 추가된다(아래 API 계약 표). FE는 T-F23-05에서 같은 URL 그대로 서버 조회로 바꾼다.
- 전달 완료 화면의 서버 조회 전환(T-F23-05, 2027-01-01 확정). 위 2026-12-29 결정 중 "보낸 내용을 sessionStorage에 저장"과 "저장하지 못하면 토스트 후 홈"을 대체한다. 주소, `확인`, 뒤로가기 동작은 그대로다.
  - 전송 직후에는 작성 화면이 아는 내용을 조회 캐시에 넣어 바로 보여 주고, 새로고침이나 새 탭에서만 C-2를 호출한다.
  - 비회원의 `viewKey`는 주소에 넣지 않고 그 탭의 sessionStorage에 둔다. 주소에 두면 주소를 공유받은 사람도 편지를 읽을 수 있기 때문이다.
  - `확인`이나 뒤로가기로 떠나면 내용 대신 "확인함" 표시를 sessionStorage에 남기고 `viewKey`를 지운다. 같은 탭에서 다시 열면 홈으로 보낸다.
  - 404는 다시 시도하지 않고 바로 홈으로 보낸다. 자동 재조회는 끈다. 조회 경로가 비로그인도 허용해서 로그인이 만료되면 401이 아니라 404가 오고, 그러면 보고 있던 회원이 홈으로 튕기기 때문이다.

## my-board 가정과의 차이

`docs/plans/my-board.md`(T-F30-03에서 재검증 예정)가 가정한 `Stamp(id, senderId(Long), receiverId(Long), keywords(1개 이상), message(nullable), readAt(nullable), createdAt)`은 이 Plan이 확정한 아래 "데이터 모델"과 두 지점이 다르다.

1. `keywords`는 **0개 이상**이다("1개 이상"이 아니다). 키워드 없이 메시지만 있는 Stamp가 유효하다(`send-stamp.md` AC, 키워드·메시지 중 하나 이상 조건은 둘 중 하나로 충분하다는 뜻이지 키워드가 필수라는 뜻이 아니다).
2. `senderId`는 **nullable**이고, `senderType`(`MEMBER`/`GUEST`) 컬럼이 추가된다. 비회원 발신 Stamp는 `senderId = null`, `senderType = GUEST`로 저장된다.

`my-board` Plan이 approved로 바뀌어 `T-F30-03`을 진행할 때 이 두 차이를 반영해야 한다.

## 기술 설계

### 전송 API 하나로 회원·비회원 흐름을 통합

`POST /api/stamps` 하나가 F-22(회원, 친구 선택 후)와 F-24(비회원, 공유 링크)를 모두 처리한다.

- 회원 흐름: 인증 쿠키로 로그인 사용자를 식별하고, Request에 `receiverId`(선택한 친구의 memberId)를 담는다. 서버는 `FriendshipRepository`로 두 사람이 실제 친구인지 검증한다(아닌 요청은 거부).
- 비회원 흐름: 인증 없이 호출하고, Request에 `shareLinkToken`을 담는다. 서버는 `ShareLinkRepository`로 토큰을 해석해 `receiverId`를 **서버가 직접 결정**한다(클라이언트가 보낸 receiverId를 신뢰하지 않음 — 비회원 요청에는애초에 receiverId 필드를 받지 않는다).
- `receiverId`와 `shareLinkToken`은 정확히 하나만 와야 한다(XOR). 회원 인증 컨텍스트가 있으면 전자, 없으면 후자를 요구한다.
- 두 흐름 모두 `keywords`(0~10개, 고정 10종 중)와 `message`(nullable)를 받고, 서비스 계층에서 "keywords 비어있으면 message가 공백이 아니어야 한다"를 검증한다(DB 제약이 아니라 Request DTO 커스텀 검증 — 이 저장소는 Entity에 비즈니스 검증을 두지 않는 컨벤션).

### 받는 사람 프리셋 진입 (friends F-54 연동)

F-54(친구 칭찬판에서 바로 도장찍기)는 친구 선택(F-20)을 생략하고 메시지 작성(F-21)부터 시작해야 한다. 라우트는 `frontend/apps/web/src/app/send-stamp/message?friendId={memberId}`로 진입한다(쿼리 파라미터로 받는 사람을 프리셋). `friends` Plan의 `T-F54-01`은 이 형식으로 링크를 생성하도록 재검증이 필요하다(이 Plan이 승인되면 `friends` Plan 쪽에 알린다).

### Stamp 키워드 저장

조인 테이블 `stamp_keyword`(stamp_id, keyword)로 저장한다(제안, 승인 필요). CSV/JSON 단일 컬럼 대신 선택한 이유: my-board의 "많이 받은 칭찬"(F-32) 등 키워드별 집계가 필요한데, 조인 테이블이면 `GROUP BY keyword`로 바로 집계되고 CSV면 애플리케이션 레벨 파싱이 필요하다. 이 저장소 컨벤션(FK는 `Long` ID만, JPA 연관관계 매핑 금지)을 따라 `StampKeywordEntity`는 `stampId`만 갖고 별도 Repository로 조회한다.

### 중복 전송 방지 (제안)

서버측 멱등 키 없이, FE가 `편지 보내기` 클릭 즉시 버튼을 비활성화하고 응답을 받을 때까지 재클릭을 막는 것으로 MVP 범위를 한정한다(제안, 승인 필요). 서버는 중복 요청을 걸러내지 않는다 — 짧은 시간에 같은 내용으로 두 번 보내도 Stamp 2개가 그대로 생성된다.

### 네트워크 오류 처리 (제안)

친구 목록 조회 실패, 전송 API 실패는 기존 토스트 컨벤션(`auth-onboarding.md`의 "잠시 후 다시 시도해 주세요." 3초)을 그대로 재사용한다(제안, 승인 필요). 전송 도중 받는 사람이 친구 관계를 끊거나 탈퇴한 경우는 BE가 `FRIEND_NOT_FOUND`(404)를 돌려주고 FE는 같은 토스트로 처리한다.

### 친구 0명 빈 상태

F-20 바텀시트의 친구 0명 빈 상태 문구는 `friends.md` Plan이 이미 보류 질문으로 추적 중이다(`docs/plans/friends.md:102`). 이 Plan에서 새로 만들지 않고 그 결정을 그대로 따른다.

## 프론트엔드 범위

- web: 친구 선택 바텀시트(F-20, 검색+격자+체크+닫기), 메시지 작성 화면(F-21, `To` 헤더 + 키워드 칩 10개 + 메시지 textarea + 카운터 + CTA), 롱프레스 토마토찍기 인터랙션(F-22), 전달 완료 화면(F-23), 비회원 진입 도착 화면(F-24). 키워드 칩 컴포넌트는 `design-system.md`에 미구현 상태라 새로 만든다.
- mobile: 명시된 네이티브 전용 기능 없음(웹뷰 화면). 롱프레스가 네이티브 제스처와 충돌하는지는 실기기 수동 확인(자동 테스트 도구 미설치).

## 백엔드 범위

- 신규 도메인 `domain/stamp`: `Stamp`/`SenderType` 모델, `StampEntity`/`StampKeywordEntity`, `StampRepository`/`StampKeywordRepository`, `StampService`, `StampController`, `StampErrorCode`.
- `SecurityConfig`에 `POST /api/stamps`의 비회원(비인증) 경로 허용 설정 추가.
- 알림 트리거 호출 지점(인터페이스만, 실제 발송은 notifications Plan 책임)을 `StampService`에 둔다.

## 데이터 모델 변경 (승인 필요)

| 대상 | 변경 | 비고 |
|---|---|---|
| `stamp` 테이블(신규) | `id, sender_id(BIGINT, nullable), sender_type(VARCHAR, MEMBER/GUEST), receiver_id(BIGINT, not null), message(VARCHAR, nullable), read_at(DATETIME, nullable), created_at, updated_at, deleted_at` | `read_at`은 `home` F-13("내 토마토 확인")이 채우는 컬럼이라 이 Plan에서는 컬럼만 만들고 채우는 로직은 만들지 않는다(정정, 2026-12-12: F-13은 my-board가 아니라 home 소유 F-ID. `home` Plan의 `T-F13-01`이 구현함) |
| `stamp_keyword` 테이블(신규) | `id, stamp_id(BIGINT, not null), keyword(VARCHAR, not null), created_at` + unique `(stamp_id, keyword)` | 고정 10종 키워드는 코드 상수로 관리하고 별도 마스터 테이블을 두지 않는다(제안) |
| `stamp` 테이블(변경, V9) | `view_key VARCHAR(64) NULL` 컬럼 추가 | 비회원 전송(`senderType = GUEST`)일 때만 전송 시점에 랜덤 값을 발급해 저장한다. 회원 전송은 `NULL`(쿠키 인증으로 충분해 불필요). C-2(단건 조회)에서 비회원 조회 키로 쓴다. (2027-01-01 확정) |

### 비회원 진입 경로 (F-24)

- `/s/{token}`(공유 링크, auth-onboarding)은 토큰을 확인한 뒤 `/send-stamp/guest/{token}`(`app/(public)/send-stamp/guest/[token]`)으로 보낸다. 이 페이지는 서버에서 `GET /api/share-links/{token}`으로 받는 사람 닉네임을 얻는다. 스트리밍 페이지는 `notFound()`로 404 상태를 줄 수 없어서, 무효 토큰은 `/s/{token}`과 같이 `proxy.ts`가 렌더링 전에 404로 응답한다.
- 회원과 비회원은 공용 작성 화면 `StampComposeScreen`을 같이 쓴다. 회원 래퍼(`MessageComposeScreen`)는 `receiverId`를 보내고, 비회원 래퍼(`GuestMessageComposeScreen`)는 `shareLinkToken`을 보낸다.
- 비회원은 전송에 성공하면 비회원 홈 `/send/{token}/done`(MEO-148, home Plan과 같은 경로)으로 이동한다. 전달 완료 화면(T-F23-01)이 생기면 그 사이에 넣는다.
- 전송 응답이 `SHARE_LINK_NOT_FOUND`나 `SHARE_LINK_INVALID`이면 "링크가 만료되었어요." 토스트를 보여 준다.
- 비회원 래퍼는 `backFallbackPath`를 넘기지 않는다. 홈은 로그인 경로이고 `/s/{token}`은 이 화면으로 다시 오기 때문이다. `StampComposeScreen`은 `backFallbackPath`가 없고 이력도 없으면 `<`를 숨기고, 도장을 찍은 뒤(도장 취소)에는 보여 준다. 이력은 `useSyncExternalStore`로 하이드레이션 뒤에 읽는다.
- 이 화면은 비회원 전용이라 로그인 여부를 확인하지 않고 항상 `shareLinkToken`으로 보낸다. 로그인한 회원이 열어도 서버는 GUEST로 저장한다. (2026-12-23 확정)

## API 계약

| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | POST | /api/stamps | 선택(회원은 쿠키 인증, 비회원은 없음) | `{ receiverId?: number, shareLinkToken?: string, keywords: string[](0~10, 고정 10종), message?: string }` — `receiverId`·`shareLinkToken` 중 정확히 하나 | 201 `{ id, createdAt, viewKey: string \| null }`(`viewKey`는 비회원 전송일 때만 값 있음, 회원 전송은 `null`) | `INVALID_SENDER_CONTEXT`(400, 둘 다 없거나 둘 다 있음), `FRIEND_NOT_FOUND`(404, receiverId가 친구 아님), `SHARE_LINK_NOT_FOUND`(404)/`SHARE_LINK_INVALID`(410, 기존 `ShareLinkErrorCode` 재사용), `EMPTY_CONTENT`(400, 키워드 0개+메시지 공백), `INVALID_KEYWORD`(400, 고정 10종 외 값, 구현 중 추가 결정) | F-22, F-24 | 확정 |
| C-2 | GET | /api/stamps/{id} | 선택(회원은 쿠키 인증 후 `senderId` 본인 확인, 비회원은 쿼리 파라미터 `viewKey`) | (Query) `viewKey?: string` — 비회원만 사용 | 200 `{ id, receiverNickname, keywords: string[], message: string \| null, createdAt }` (`receiverNickname`은 받는 사람이 탈퇴했으면 고정 문구 `"탈퇴한 회원"`) | `STAMP_NOT_FOUND`(404, 존재하지 않음·본인이 보낸 것 아님·`viewKey` 불일치를 모두 같은 코드로 응답해 존재 여부를 드러내지 않음) | F-23 | 확정 |

- 공통: 응답 상태코드와 오류 형식은 `backend/CLAUDE.md`의 "API 응답 표준"을 따른다 (`{ name, message }`).
- Swagger 선조회 결과: `/api/stamps` 경로 없음(미구현 확인됨, 2026-12-12). 2026-12-29 재조회: `POST /api/stamps`가 Swagger에 있고 응답 `{ id, createdAt }`이 이 표와 같다. 이제 Swagger가 기준이다. 2027-01-01 재조회: C-1 응답의 `viewKey`와 C-2가 Swagger에 반영됐고 필드가 이 표와 같다. Swagger에는 null 여부와 에러 name이 나오지 않아 그 부분은 BE 코드로 확인했다.

## 구현 순서와 의존성

1. API 계약 표 승인 (C-1) + 데이터 모델 변경 승인
2. 공통 준비 Task: BE `T-F20-00`, 웹 `T-F20-02`(stamp 전송 API 상수, Zod 스키마, 전송 mutation 훅, MSW 핸들러. 계약 C-1 확정만 선행이라 BE와 서로 기다리지 않는다. 전송을 쓰는 `T-F22-01`, `T-F23-01`, `T-F24-02`가 선행으로 둔다)
3. BE Task들(`T-F21-01`, `T-F24-01`) ∥ FE Task들(`T-F20-01`, `T-F21-02`, `T-F22-01`, `T-F23-01`, `T-F24-02`, MSW 목 — `T-F01-98` 선행)
4. 실서버 연동 확인 Task (`T-F20-99`, BE 완료 후)

## 테스트 전략

- BE: `StampService` 단위 테스트 — 키워드/메시지 조건부 필수(공백 trim 포함), 친구 아닌 대상에게 전송 거부, 비회원 플로우(`senderId=null`, `senderType=GUEST` 저장), `shareLinkToken` 무효/만료 시 에러, `receiverId`·`shareLinkToken` 동시 입력/동시 누락 거부.
- FE-web: 컴포넌트(키워드 칩 다중 선택, 글자 수 카운터, CTA 활성화 조건), 훅(롱프레스 완료 판정), E2E(Playwright) — 회원 흐름 전체(친구 선택→메시지 작성→전송→전달 완료), 비회원 흐름 전체(공유 링크 진입→전송→비회원 홈).
- FE-mobile: 테스트 도구 미설치. 롱프레스가 네이티브 제스처와 충돌하지 않는지 사람이 실기기에서 확인(미검증 상태로 둠).
- 자동 검증이 불가능해 사람이 확인할 AC: 실제 푸시 알림 수신(F-60, notifications 범위), 비회원 홈에서 `내 칭찬판 만들기`의 실제 앱스토어/앱 내 로그인 분기(F-16, home 범위) — 이 Plan은 트리거·라우팅까지만 검증한다.

## Tasks

| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F20-00 | `domain/stamp` 공통 모델: `Stamp`/`SenderType` 모델, `StampEntity`/`StampKeywordEntity`, Repository, `StampErrorCode`, DB 마이그레이션(`stamp`, `stamp_keyword`) | BE | F-20~F-24 | backend/src/main/java/com/meotto/api/domain/stamp/**, backend/src/main/resources/db/migration/** | 데이터 모델 변경 승인 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-120 |
| T-F20-01 | 친구 선택 바텀시트(검색 입력 + 격자 + 체크 선택 + `X` 닫기) | FE-web | F-20 AC | frontend/apps/web/src/components/features/send-stamp/**, frontend/apps/web/src/app/(protected)/send-stamp/** | T-F01-98, friends 계약 C-1·C-2(구현됨) | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-121 |
| T-F20-02 | 웹 공통 준비: stamp 전송 API 상수, Zod 스키마, 전송 mutation 훅, MSW 핸들러 | FE-web | F-21~F-24 | frontend/apps/web/src/components/features/send-stamp/constants/**, frontend/apps/web/src/components/features/send-stamp/schemas/**, frontend/apps/web/src/components/features/send-stamp/queries/**, frontend/apps/web/src/mocks/** | 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-139 |
| T-F21-01 | 전송 API(C-1): 회원/비회원 통합 처리, 친구 관계 검증, 키워드/메시지 조건부 필수 검증, 알림 트리거 호출 지점 | BE | F-21, F-22 AC | backend/src/main/java/com/meotto/api/domain/stamp/** | T-F20-00, 계약 C-1 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-124 |
| T-F21-02 | 메시지 작성 화면: `To` 헤더, 키워드 칩 10개(신규 컴포넌트), 메시지 textarea+카운터, CTA 활성화 조건 | FE-web | F-21 AC | frontend/apps/web/src/components/features/send-stamp/**, frontend/apps/web/src/components/ui/KeywordChip/** | T-F20-01, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-125 |
| T-F22-01 | 롱프레스 토마토찍기: 완료 시 도장 찍힘 + 버튼 `편지 보내기`로 전환, `<`로 취소 시 입력 유지, 찍은 뒤 칩/메시지 수정 불가, 전송 중 재클릭 방지 | FE-web | F-22 AC | frontend/apps/web/src/components/features/send-stamp/** | T-F21-02, T-F20-02 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 + 실기기(네이티브 제스처 충돌) | MEO-126 |
| T-F23-01 | 전달 완료 화면: 날짜/To/키워드/메시지 렌더(로컬 상태, `/send-stamp/complete/{id}`, sessionStorage로 새로고침 유지), `확인`과 뒤로가기 시 홈/비회원 홈 이동 | FE-web | F-23 AC | frontend/apps/web/src/components/features/send-stamp/**, frontend/apps/web/src/app/(protected)/send-stamp/**, frontend/apps/web/src/app/(public)/send-stamp/guest/[token]/complete/**, frontend/apps/web/src/components/ui/LetterCard/**, frontend/apps/web/src/components/features/home/components/NewLettersScreen/**(LetterCard 이동에 따른 호출부 수정) | T-F22-01, T-F20-02, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-128 |
| T-F23-02 | 가정 재검증: `home` Plan 확정 후 F-10/F-11/F-12 이동 라우팅을 실제 계약과 대조 | FE-web | F-23 | frontend/apps/web/src/components/features/send-stamp/** | `home` Plan 확정 | 수동 확인: 라우팅 대조 | MEO-122 |
| T-F23-03 | 가정 재검증: `notifications` Plan 확정 후 알림 트리거 호출부를 실제 계약으로 교체 | BE | F-22 | backend/src/main/java/com/meotto/api/domain/stamp/** | `notifications` Plan 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-123 |
| T-F24-01 | 비회원 전송 지원: `SecurityConfig` permitAll 설정, `shareLinkToken`→`receiverId` 서버측 해석, 비회원 플로우 저장(`senderId=null`, `senderType=GUEST`) | BE | F-24 AC | backend/src/main/java/com/meotto/api/domain/stamp/**, backend/src/main/java/com/meotto/api/global/config/** | T-F21-01 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-127 |
| T-F24-02 | 비회원 진입 도착 화면: 공유 링크로 진입 시 친구 선택 생략하고 F-21부터 시작, `shareLinkToken` 전달, 전송 후 비회원 홈 이동 | FE-web | F-24 AC | frontend/apps/web/src/app/(public)/send-stamp/**, frontend/apps/web/src/components/features/send-stamp/** | T-F21-02, T-F20-02, auth-onboarding `T-F04-02`(구현됨) | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-129 |
| T-F23-04 | 단건 조회 API(C-2): `stamp.view_key` 컬럼 추가(V9), 전송 시 비회원 `viewKey` 발급(C-1 응답 확장), 조회 시 회원 본인/비회원 viewKey 검증, 탈퇴 수신자 닉네임 고정 문구 처리 | BE | F-23 AC | backend/src/main/java/com/meotto/api/domain/stamp/**, backend/src/main/resources/db/migration/** | T-F21-01, 계약 C-2 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-187 |
| T-F23-05 | 전달 완료 화면을 서버 단건 조회(C-2)로 전환: 조회 훅과 스키마, 전송 응답 `viewKey`, MSW 핸들러, 조회 중과 실패 화면, 저장소 토스트 처리 제거 | FE-web | F-23 AC | frontend/apps/web/src/components/features/send-stamp/**, frontend/apps/web/src/app/(protected)/send-stamp/complete/**, frontend/apps/web/src/app/(public)/send-stamp/guest/[token]/complete/**, frontend/apps/web/src/mocks/handlers/stamp.ts | T-F23-01, T-F23-04, 계약 C-2 확정 | cd frontend && pnpm lint && pnpm check-types && pnpm test | MEO-188 |
| T-F20-99 | 실서버 연동 확인 | FE-web | F-20~F-24 | - | T-F21-01, T-F24-01, T-F23-04, T-F23-05 | 수동 확인: `NEXT_PUBLIC_API_MOCKING` 끄고 친구 선택→메시지 작성→전송→전달 완료 전체 흐름(회원), 공유 링크 진입→전송 흐름(비회원). 목으로만 본 AC는 "실서버 연동 미검증" | MEO-130 |

AC 연결: "친구 선택해야 진행 가능" → T-F20-01. "비회원은 친구 선택 생략" → T-F24-02. "`To` 표시" → T-F21-02. "키워드 개수 제한 없음" → T-F21-02. "키워드·메시지 중 하나 이상, 공백 메시지는 메시지 없음으로 처리" → T-F21-01, T-F21-02. "롱프레스 완료해야 도장 찍힘" → T-F22-01. "찍은 뒤 칩/메시지 수정 불가, `<` 취소 시 입력 유지" → T-F22-01. "편지 보내기 시점에 전송" → T-F21-01, T-F22-01. "전달 완료 화면 표시 항목" → T-F23-01, T-F23-04(서버 단건 조회), T-F23-05. "새로고침과 새 탭, 조회 중과 실패, 저장소를 못 쓰는 환경" → T-F23-05. "확인 시 홈/비회원 홈 이동" → T-F23-01(가정), T-F23-02(재검증). "전송 완료 후 푸시 알림" → T-F21-01(트리거만), T-F23-03(재검증). "비회원 홈 내 칭찬판 만들기" → home Plan 범위(참조만, Task 없음). "비회원 발신 기록은 가입 후 연결 안 됨" → T-F24-01. 연결되지 않은 AC 없음.
