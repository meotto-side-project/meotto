import { http, HttpResponse } from "msw";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";

import { apiUrl } from "../apiUrl";

export const accountHandlers = [
  http.post(
    apiUrl(ACCOUNT_ENDPOINTS.logout),
    () => new HttpResponse(null, { status: 204 }),
  ),
];
