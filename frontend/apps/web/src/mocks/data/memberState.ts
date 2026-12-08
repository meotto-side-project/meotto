// GET /api/members/me 목이 가입 완료(signup-profile)와 프로필 변경(PATCH profile) 결과를
// 돌려주도록 auth·account 핸들러가 함께 쓰는 메모리 상태다. 테스트는 setup.ts에서 매번 초기화한다.
export interface MockMember {
  id: number;
  nickname: string;
  handle: string | null;
  profileImageUrl: string | null;
  notificationEnabled: boolean;
  boardPublic: boolean;
  sentPraiseVisibility: "ALL" | "NAME_ONLY" | "PRIVATE";
  profileCompleted: boolean;
}

const initialMember = (): MockMember => ({
  id: 1,
  nickname: "토마토",
  handle: null,
  profileImageUrl: null,
  notificationEnabled: true,
  boardPublic: true,
  sentPraiseVisibility: "ALL",
  profileCompleted: false,
});

let member = initialMember();

export const getMockMember = (): MockMember => ({ ...member });

export const updateMockMember = (changes: Partial<MockMember>) => {
  member = { ...member, ...changes };
};

export const resetMockMember = () => {
  member = initialMember();
};
