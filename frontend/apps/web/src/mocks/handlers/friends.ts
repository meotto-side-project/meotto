import { http, HttpResponse } from "msw";

import { FRIEND_ERROR_NAMES } from "@/components/features/friends/constants/errorNames";
import { FRIEND_ENDPOINTS } from "@/components/features/friends/constants/url";
import {
  addFriendRequestSchema,
  type FriendListItem,
} from "@/components/features/friends/schemas/friends";

import { apiUrl } from "../apiUrl";
import { getMockMember } from "../data/memberState";

const SEARCH_PATH = "/api/friends/search";
const PROFILE_PATH = "/api/friends/:memberId";

// 로그인 사용자는 auth·account 목과 같은 data/memberState 회원이다.
export const FRIEND_MOCK_ME_ID = getMockMember().id;

const otherMembers: FriendListItem[] = [
  {
    id: 2,
    nickname: "김지운",
    handle: "jiwoon",
    profileImageUrl: "https://images.meotto.test/profile/2.jpg",
  },
  { id: 3, nickname: "이토마", handle: "tomato_lee", profileImageUrl: null },
  { id: 4, nickname: "박멋토", handle: "meotto_park", profileImageUrl: null },
  {
    id: 5,
    nickname: "Tomato Kim",
    handle: "kimtomato",
    profileImageUrl: "https://images.meotto.test/profile/5.jpg",
  },
];

const initialFriendIds = () => [3, 2];

// 최근 추가한 친구가 앞에 오도록 유지한다(C-3 정렬). 테스트는 beforeEach에서 초기화한다.
let friendIds = initialFriendIds();

export const resetFriendsMockState = () => {
  friendIds = initialFriendIds();
};

// 전송 목(stamp)이 받는 사람이 친구인지 확인할 때 쓴다.
export const isMockFriend = (memberId: number) => friendIds.includes(memberId);

const allMembers = (): FriendListItem[] => {
  const { id, nickname, handle, profileImageUrl } = getMockMember();
  return [{ id, nickname, handle, profileImageUrl }, ...otherMembers];
};

const findMember = (id: number) =>
  allMembers().find((member) => member.id === id);

const memberNotFound = () =>
  HttpResponse.json(
    {
      name: FRIEND_ERROR_NAMES.memberNotFound,
      message: "해당 회원을 찾을 수 없습니다.",
    },
    { status: 404 },
  );

// 계약 표에는 없지만 BE GlobalExceptionHandler가 실제로 돌려주는 공통 검증 에러다.
const GLOBAL_ERROR_NAMES = {
  invalidRequestBody: "INVALID_REQUEST_BODY",
  validationError: "VALIDATION_ERROR",
  constraintViolation: "CONSTRAINT_VIOLATION",
} as const;

const badRequest = (name: string, message: string) =>
  HttpResponse.json({ name, message }, { status: 400 });

const UNREADABLE = Symbol("unreadable");

const readJson = async (request: Request): Promise<unknown> => {
  try {
    return await request.json();
  } catch {
    return UNREADABLE;
  }
};

export const friendsHandlers = [
  http.get(apiUrl(SEARCH_PATH), ({ request }) => {
    const rawQuery = new URL(request.url).searchParams.get("query") ?? "";
    if (rawQuery.trim() === "") {
      return HttpResponse.json([]);
    }
    // BE처럼 앞뒤 공백을 지우지 않고 그대로 부분일치 검색한다.
    const query = rawQuery.toLowerCase();

    return HttpResponse.json(
      allMembers()
        .filter(
          (member) =>
            member.id !== FRIEND_MOCK_ME_ID &&
            (member.nickname.toLowerCase().includes(query) ||
              (member.handle?.toLowerCase().includes(query) ?? false)),
        )
        .map((member) => ({
          ...member,
          isFriend: friendIds.includes(member.id),
        })),
    );
  }),
  http.get(apiUrl(FRIEND_ENDPOINTS.list), () =>
    HttpResponse.json(
      friendIds.flatMap((id) => {
        const member = findMember(id);
        return member ? [member] : [];
      }),
    ),
  ),
  http.post(apiUrl(FRIEND_ENDPOINTS.add), async ({ request }) => {
    const json = await readJson(request);
    if (json === UNREADABLE) {
      return badRequest(
        GLOBAL_ERROR_NAMES.invalidRequestBody,
        "요청 본문을 읽을 수 없습니다.",
      );
    }
    const parsed = addFriendRequestSchema.safeParse(json);
    if (!parsed.success) {
      return badRequest(
        GLOBAL_ERROR_NAMES.validationError,
        "friendId: 0보다 커야 합니다",
      );
    }
    if (parsed.data.friendId === FRIEND_MOCK_ME_ID) {
      return HttpResponse.json(
        {
          name: FRIEND_ERROR_NAMES.cannotAddSelf,
          message: "자기 자신은 친구로 추가할 수 없습니다.",
        },
        { status: 400 },
      );
    }
    if (!findMember(parsed.data.friendId)) {
      return memberNotFound();
    }

    const { friendId } = parsed.data;
    if (!friendIds.includes(friendId)) {
      friendIds = [friendId, ...friendIds];
    }
    return new HttpResponse(null, { status: 204 });
  }),
  // 숫자가 아닌 경로(/search 등)는 넘겨서, server.use로 이 핸들러를 앞에 덮어써도 검색을 가로채지 않게 한다.
  http.get(apiUrl(PROFILE_PATH), ({ params }) => {
    const memberId = String(params.memberId);
    if (!/^\d+$/.test(memberId)) {
      return;
    }

    if (Number(memberId) <= 0) {
      return badRequest(
        GLOBAL_ERROR_NAMES.constraintViolation,
        "getProfile.memberId: 0보다 커야 합니다",
      );
    }

    const member = findMember(Number(memberId));
    if (!member) {
      return memberNotFound();
    }
    return HttpResponse.json({
      ...member,
      isFriend: friendIds.includes(member.id),
    });
  }),
];
