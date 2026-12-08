import { http, HttpResponse } from "msw";

import { ACCOUNT_ENDPOINTS } from "@/components/features/account/constants/url";

import { apiUrl } from "../apiUrl";

export const accountHandlers = [
  http.delete(
    apiUrl(ACCOUNT_ENDPOINTS.withdraw),
    () => new HttpResponse(null, { status: 204 }),
  ),
];
