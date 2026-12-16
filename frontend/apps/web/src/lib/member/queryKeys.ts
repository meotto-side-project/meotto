export const memberQueryKeys = {
  all: ["member"] as const,
  me: () => [...memberQueryKeys.all, "me"] as const,
};

// 설정 저장 중에는 내 정보를 자동으로 다시 불러오지 않도록 useMeQuery가 이 키를 확인한다.
export const memberMutationKeys = {
  settings: [...memberQueryKeys.all, "settings"] as const,
};
