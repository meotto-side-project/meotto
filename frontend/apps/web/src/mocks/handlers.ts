import type { AnyHandler } from "msw";

import { accountHandlers } from "./handlers/account";
import { authHandlers } from "./handlers/auth";
import { badgesHandlers } from "./handlers/badges";
import { boardHandlers } from "./handlers/board";
import { friendsHandlers } from "./handlers/friends";
import { homeHandlers } from "./handlers/home";
import { memberShareLinkHandlers } from "./handlers/memberShareLink";
import { notificationHandlers } from "./handlers/notification";
import { profileImageHandlers } from "./handlers/profileImage";
import { shareLinkHandlers } from "./handlers/shareLink";
import { stampHandlers } from "./handlers/stamp";

// 기능별 핸들러는 src/mocks/handlers/[feature].ts에 두고 이 목록에만 추가한다.
// browser.ts(개발)와 server.ts(서버 컴포넌트·테스트)가 이 목록을 함께 쓴다.
export const handlers: AnyHandler[] = [
  ...authHandlers,
  ...shareLinkHandlers,
  ...accountHandlers,
  ...profileImageHandlers,
  ...memberShareLinkHandlers,
  ...friendsHandlers,
  ...stampHandlers,
  ...homeHandlers,
  ...badgesHandlers,
  ...boardHandlers,
  ...notificationHandlers,
];
