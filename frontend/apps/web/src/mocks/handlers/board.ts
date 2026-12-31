import { http, HttpResponse } from "msw";

import { BOARD_ENDPOINTS } from "@/components/features/board/constants/url";

import { apiUrl } from "../apiUrl";

const checkInHandler = http.post(
  apiUrl(BOARD_ENDPOINTS.checkIn),
  () => new HttpResponse(null, { status: 204 }),
);

export const boardHandlers = [checkInHandler];
