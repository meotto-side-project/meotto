# Plan: 친구

- Spec: docs/specs/friends.md
- F-ID: F-50 ~ F-54
- 상태: approved
- 선행 Plan: `auth-onboarding`(F-03, Member) 하드 / `mypage-settings`(F-42, F-43) 소프트 / `my-board`(stamp 도메인, 미작성) 하드(범위 축소로 회피) / `send-stamp`(F-21~F-24, approved) 하드(F-54 / T-F54-01만)
- Linear 상위 이슈: FE MEO-98, BE MEO-99

## 선행 Plan과 가정

| 선행 | 종류(하드/소프트) | 상태 | 이 Plan이 가정하는 것 |
|---|---|---|---|
| auth-onboarding (F-03, `Member`) | 하드 | approved, 구현됨 | `Member` Entity·Repository(`findByIdAndDeletedAtIsNull`, `findByHandle` 등)를 그대로 재사용한다. 프로필 요약 필드(`nickname`, `handle`, `profileImageUrl`)는 이미 존재한다 |
| my-board (F-30~F-35, stamp 도메인) | 하드 | **미작성** (Plan도 `domain/stamp`도 없음) | F-53(친구 칭찬판)의 "상자 속 토마토", "많이 받은 칭찬", "나와의 토마토 기록", "배지 컬렉션"과 F-52(친구 목록)의 "나와 주고받은 토마토 수"는 전부 stamp 데이터가 필요하다. **범위 축소(선택지 C)로 처리**: 이번 Plan은 이 필드들을 전부 제외한 최소 화면만 만든다. `my-board`/stamp Plan이 생기면 그 Plan의 Task로 이 화면들에 카운트·목록을 채워 넣는다(이 Plan에 재검증 Task를 미리 걸어두지 않는다 — 아직 없는 Plan의 Task ID를 선행으로 못 쓰기 때문) |
| send-stamp (F-20~F-24) | 하드 | approved, 메시지 작성 라우트 구현됨 | F-54("친구 칭찬판에서 곧바로 도장 보내기")는 `send-stamp` Plan "받는 사람 프리셋 진입"이 정한 `/send-stamp/message?friendId={memberId}`로 진입한다(쿼리 파라미터로 받는 사람을 프리셋). 이 라우트(`app/(protected)/send-stamp/message/page.tsx`)는 구현돼 있어 `토마토 보내기` 탭 시 이동은 실서버에서 확인했다(MEO-110). 도장 전송 자체는 `send-stamp` 쪽에서 확인한다 |
| mypage-settings (F-42 `내 칭찬판 공개`, F-43 `보낸 칭찬 공개`) | 소프트 | approved, 일부 구현됨 | 이번 Plan의 F-53은 최소 shell만 다뤄서 공개 설정에 따른 분기가 필요 없다(아래 "결정 사항" 참고). `my-board`/stamp 연계로 전체 칭찬판을 채울 때 다시 필요해진다 |

## 결정 사항

- 친구 추가는 **양방향**이다: 한쪽이 추가하면 즉시 서로 친구가 되고, 상대의 친구 목록에도 바로 보인다. 수락 절차 없음(Spec 그대로).
- MVP에서는 **추천 친구 기능이 없다**. 검색 모드에 추천 친구 영역(제목 포함)을 두지 않는다. 디자인의 `추천 친구` 제목도 검색 결과와 헷갈려 제외한다.
- F-53(친구 칭찬판)은 이번 Plan에서 **최소 shell만** 만든다: 뒤로가기, 프로필 사진, 이름, `@아이디`, 친구 여부에 따른 버튼(`친구 추가하기` 또는 `토마토 보내기`)만 포함한다. "나와 주고 받은 토마토 N개", 상자, 많이 받은 칭찬, 기록, 배지 컬렉션은 전부 제외한다.
- F-52(친구 목록)도 같은 이유로 사진·이름·`@아이디`만 표시하고, "나와 주고받은 토마토 수" 배지는 제외한다.
- 위 두 결정 때문에 F-53에는 `내 칭찬판 공개`(F-42) Off 분기가 필요 없다 — Off가 가리는 건 상자·기록 등 제외된 내용뿐이고, 최소 shell의 헤더는 공개 여부와 무관하게 항상 같다.
- 친구 "해제(삭제)" API는 이번 Plan 범위 밖이다(Spec에 명시 없음, 비차단 질문). 필요해지면 별도 계약으로 추가한다.
- 이미 친구인 상대에게 다시 "친구 추가"를 호출해도 에러 없이 멱등하게 204를 반환한다(이중 탭 방지 목적, 별도 해제 기능이 없으므로 에러로 막을 이유가 없다).
- 검색 결과에서 본인은 제외한다(C-1).
- 친구 목록(F-52)은 최근 추가한 친구가 위로 오도록 정렬한다(friendship 생성 시각 내림차순, C-3).
- 제한된 칭찬판(F-53, `내 칭찬판 공개` Off)은 Spec 본문 그대로다: "상자 속 전체 토마토 N개"와 도장 격자, 많이 받은 칭찬까지만 보이고, 나와의 토마토 기록·배지 컬렉션은 가린다. 다만 이번 Plan에서는 F-53을 최소 shell로 축소했으므로(위 결정 참고) 상자·많이 받은 칭찬 자체도 아직 구현하지 않는다 — 이 결정은 my-board/stamp Plan에서 상세 구현 시 "공개 Off일 때 어디까지 보여줄지"의 기준으로 넘긴다. `보낸 칭찬 공개`(F-43)가 도장 상세/기록에 구체적으로 어떻게 적용되는지는 별개 질문으로 "보류 질문"에 남겨둔다.

## 기술 설계

- 신규 도메인 `domain/friend`. `Member`처럼 FK는 `Long` ID만 쓰고 JPA 연관관계는 쓰지 않는다.
- 친구 관계는 **양방향 대칭 복제**로 저장한다: A가 B를 추가하면 `(member_id=A, friend_id=B)`와 `(member_id=B, friend_id=A)` 두 행을 함께 만든다. 조회가 항상 `member_id = :me` 단일 조건으로 끝나 쿼리가 단순해진다.
- 자기 자신 추가는 막는다(`CANNOT_ADD_SELF`).
- 탈퇴 회원(`Member.deletedAt`)은 검색 결과·목록·단일 프로필 조회에서 전부 제외한다(`MemberRepository`의 기존 `AndDeletedAtIsNull` 패턴 재사용).
- 검색·목록·단일 프로필 응답에는 현재 로그인 사용자 기준 `isFriend`를 같이 내려줘서 FE가 버튼 상태를 바로 그릴 수 있게 한다.
- F-54는 BE 변경이 없다. FE가 친구 칭찬판의 `토마토 보내기`를 누르면 받는 사람이 이미 정해진 상태로 메시지 작성 화면에 진입한다(`/send-stamp/message?friendId={memberId}`, `send-stamp` Plan "받는 사람 프리셋 진입" 참고).

## 프론트엔드 범위

- web: 친구 탭 메인(검색 입력창 + `+ 친구 추가하기` + 친구 목록), 검색 모드(친구 탭 화면 안에서 전환, 이름 검색 + 취소 + 결과 목록, 추천 친구 영역 없음), 친구 칭찬판 최소 shell 화면, 친구 추가 버튼 상태 공유 컴포넌트(검색 결과 행·칭찬판에서 재사용)
- mobile: 없음(웹뷰 화면, 네이티브 전용 기능 없음)

## 백엔드 범위

- 도메인/패키지: `domain/friend`(친구 관계 Entity·Repository·Service·Controller), `domain/member`(기존 조회 재사용, 변경 없음)

## 데이터 모델 변경 (승인 필요)

| 대상 | 변경 | 비고 |
|---|---|---|
| `friendship` 테이블 | 신규: id, member_id, friend_id + BaseEntity 컬럼 | 제안. `(member_id, friend_id)` 유니크. 양방향이라 추가 1회에 행 2개 생성 |

## API 계약

| ID | Method | Path | 인증 | Request | Response | 에러(name) | F-ID | 상태 |
|---|---|---|---|---|---|---|---|---|
| C-1 | GET | /api/friends/search?query={q} | 필요 | 쿼리 파라미터 `query`. `nickname` 또는 `handle`에 포함(부분일치, 대소문자 구분 없음)되면 매칭. 본인은 결과에서 제외 | 200 `[{ id, nickname, handle, profileImageUrl, isFriend }]` | - | F-50 | 확정 |
| C-2 | POST | /api/friends | 필요 | `{ friendId }` | 204 | `CANNOT_ADD_SELF`(400), `MEMBER_NOT_FOUND`(404) | F-51 | 확정 |
| C-3 | GET | /api/friends | 필요 | - | 200 `[{ id, nickname, handle, profileImageUrl }]`, 최근 추가순(friendship 생성 시각 내림차순) | - | F-52 | 확정 (토마토 수 배지 제외 — "결정 사항" 참고) |
| C-4 | GET | /api/friends/{memberId} | 필요 | - | 200 `{ id, nickname, handle, profileImageUrl, isFriend }` | `MEMBER_NOT_FOUND`(404) | F-53 | 확정 (최소 shell — "결정 사항" 참고) |

- 공통: 응답 상태코드와 오류 형식은 backend/CLAUDE.md의 "API 응답 표준"을 따른다 (`{ name, message }`).
- 새 필드와 경로는 모두 Spec에 없는 설계(제안)이므로 승인 대상이다. 보류 행은 없다(C-1~C-4 모두 확정).
- Swagger에 `/api/friends*` 4개 operation이 반영되어 있고 C-1~C-4의 경로·메서드·요청·응답 필드가 표와 일치함을 확인했다(2026-12-10 조회). 이후 기준은 Swagger다.

## 구현 순서와 의존성

1. API 계약 표 승인 (`확정` 행: C-1, C-2, C-3, C-4)
2. 공통 준비 `T-F50-00`
3. BE Task들 ∥ FE Task들(MSW는 MEO-38로 이미 설치됨 — 별도 Task 없음)
4. 실서버 연동 확인 `T-F50-99`
5. F-53/F-52의 카운트·보드 내용은 `my-board`/stamp Plan이 생긴 뒤 그 Plan에서 별도 Task로 이어간다(이 Plan에는 Task를 만들지 않음)

## 테스트 전략

- BE: `FriendService` 단위 테스트 — 양방향 추가(양쪽에 행 생성), 자기 자신 추가 거부, 중복 추가 멱등 처리, 탈퇴 회원 제외, 검색/목록/단일 조회의 `isFriend` 계산
- FE-web: 컴포넌트·훅(Vitest + RTL) — 검색 입력, 친구 추가 버튼 상태 전환, 목록 렌더링. E2E(Playwright) — 검색→추가→목록→칭찬판 이동 흐름
- 사람이 확인할 AC: F-54(실제 도장 보내기 전체 흐름)는 `send-stamp` 쪽 구현이 끝나야 실서버로 확인 가능 — 그 전까지는 "`/send-stamp/message?friendId=` 링크 이동만 확인, 도장 전송 자체는 미검증"

## Tasks

| ID | 제목 | 영역 | F-ID / AC | 수정 경로 | 선행 | 검증 방법 | Linear |
|---|---|---|---|---|---|---|---|
| T-F50-00 | 웹 공통 준비: friend 쿼리 키·엔드포인트 상수, Zod 스키마, Friend 탭 틀 | FE-web | F-50~F-54 | frontend/apps/web/src/components/features/friends/** | T-F01-00(auth-onboarding), 계약 C-2 확정 | cd frontend && pnpm lint && pnpm check-types | MEO-100 |
| T-F50-01 | 친구 검색 API(C-1) | BE | F-50 | backend/src/main/java/com/meotto/api/domain/friend/** | T-F51-01, 계약 C-1 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-102 |
| T-F50-02 | 친구 검색 모드(입력, 결과 목록, 추천 친구 영역 없음) | FE-web | F-50 | frontend/apps/web/src/components/features/friends/** | T-F50-00, 계약 C-1 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-105 |
| T-F51-01 | 친구 관계 Entity·Repository와 친구 추가 API(C-2) (스키마 승인 필요) | BE | F-51 | backend/src/main/java/com/meotto/api/domain/friend/** | 데이터 모델 승인 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-101 |
| T-F51-02 | 친구 추가 버튼(검색 결과 행·칭찬판 공용 컴포넌트) | FE-web | F-51 AC | frontend/apps/web/src/components/features/friends/** | T-F50-00, 계약 C-2 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-106 |
| T-F52-01 | 친구 목록 API(C-3) | BE | F-52 | backend/src/main/java/com/meotto/api/domain/friend/** | T-F51-01, 계약 C-3 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-103 |
| T-F52-02 | 친구 목록 화면(사진·이름·`@아이디`, 토마토 수 배지 제외) | FE-web | F-52 AC | frontend/apps/web/src/components/features/friends/** | T-F50-00, 계약 C-3 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-107 |
| T-F53-01 | 친구 단일 프로필 조회 API(C-4) | BE | F-53 | backend/src/main/java/com/meotto/api/domain/friend/** | T-F51-01, 계약 C-4 확정 | cd backend && ./gradlew spotlessCheck checkstyleMain test | MEO-104 |
| T-F53-02 | 친구 칭찬판 최소 shell 화면(헤더 + 상태별 버튼) | FE-web | F-53 AC | frontend/apps/web/src/components/features/friends/** | T-F50-00, T-F51-02, 계약 C-4 확정 | cd frontend && pnpm lint && pnpm check-types. 수동 확인: MSW 목 | MEO-108 |
| T-F54-01 | 친구 칭찬판에서 도장찍기 진입(친구 선택 생략) | FE-web | F-54 AC | frontend/apps/web/src/components/features/friends/** | T-F53-02, `send-stamp` Plan의 받는 사람 프리셋 진입(`/send-stamp/message?friendId={memberId}`). 라우트 화면은 `send-stamp` Task에서 구현 | 수동 확인: `토마토 보내기` 탭 시 위 경로로 이동하는지만 (메시지 작성 화면과 실제 도장 전송은 `send-stamp` 완성 후) | MEO-109 |
| T-F50-99 | 실서버 연동 확인 | FE-web | F-50~F-54 | - | T-F50-01, T-F51-01, T-F52-01, T-F53-01 | 수동 확인: `NEXT_PUBLIC_API_MOCKING` 끄고 검색·추가·목록·칭찬판 흐름. 목으로만 본 AC는 "실서버 연동 미검증" | MEO-110 |

AC 연결: "친구 목록 항목 탭 시 친구 칭찬판 이동" → T-F52-02, T-F53-02. "친구 추가 후 버튼이 `친구`로 바뀜"·"양방향" → T-F51-01, T-F51-02. "토마토 보내기 탭 시 F-21 이동" → T-F54-01. "MVP 추천 없음" → T-F50-02. "검색은 닉네임·`@아이디` 대상"·"검색 결과에 본인 제외" → T-F50-01, T-F50-02. "친구 목록 최근 추가순 정렬" → T-F52-01, T-F52-02. "제한된 칭찬판은 F-53 설명 항목까지만" → my-board/stamp Plan에서 구현(이 Plan은 F-53 최소 shell만이라 Task 연결 없음, 위 "보류 질문" 참고). 연결되지 않은 AC 없음.

## 보류 질문

- 친구 0명/검색 결과 없음 빈 상태 UI (Spec에 설명 없음, FE Task에서 합리적 기본값으로 처리 예정 — 차단 아님)
- 탈퇴한 친구의 칭찬판 접근 시 화면(에러/빈 화면) — 차단 아님, C-4가 `MEMBER_NOT_FOUND`를 던지므로 FE가 그 에러를 어떤 화면으로 보여줄지만 정하면 됨
- F-53 전체 칭찬판 내용(상자·많이 받은 칭찬·기록·배지)과 F-52의 토마토 수 — `my-board`/stamp Plan에서 다룸(이 Plan 범위 밖). 제한된 칭찬판에서 어디까지 보이는지의 규칙은 Spec에서 확정됨(`docs/specs/friends.md` AC 참고) — 남은 것은 `보낸 칭찬 공개`(F-43)가 "많이 받은 칭찬"의 개별 도장 상세·기록에 어떻게 적용되는지뿐(`docs/specs/friends.md`의 Open Questions 참고)
