import { ApiError } from "@/lib/api/ApiError";
import { get } from "@/lib/api/client";

import { HOME_ENDPOINTS } from "../constants/url";
import { homeGuestResponseSchema } from "../schemas/home";

export async function resolveHomeGuest(token: string) {
  try {
    const data = await get<unknown>(HOME_ENDPOINTS.guest(token));
    return homeGuestResponseSchema.parse(data);
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 404 || error.status === 410)
    ) {
      return null;
    }
    throw error;
  }
}
