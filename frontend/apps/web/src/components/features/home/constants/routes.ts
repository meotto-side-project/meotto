import { FRIEND_ROUTES } from "@/components/features/friends/constants/routes";

export const HOME_ROUTES = {
  home: FRIEND_ROUTES.home,
  myBoard: FRIEND_ROUTES.my,
  friendBoard: FRIEND_ROUTES.profile,
} as const;
