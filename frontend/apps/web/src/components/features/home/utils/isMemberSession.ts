import { isSessionEnded } from "@/lib/api/ApiError";
import { get } from "@/lib/api/client";
import { memberResponseSchema } from "@/lib/member/schemas";
import { MEMBER_ENDPOINTS } from "@/lib/member/url";

// 공개 페이지에서 비회원의 401이 로그인 화면 이동으로 번지지 않도록 useQuery를 쓰지 않고 직접 조회한다.
// (전역 세션 종료 처리는 QueryCache/MutationCache의 onError에만 걸려 있다.)
// 세션 종료(401 후 재발급 실패)만 비회원으로 본다. 네트워크·5xx 같은 조회 실패는 회원 여부를 알 수 없으므로 던진다.
export async function isMemberSession(): Promise<boolean> {
  try {
    memberResponseSchema.parse(await get<unknown>(MEMBER_ENDPOINTS.me));
    return true;
  } catch (error) {
    if (isSessionEnded(error)) return false;
    throw error;
  }
}
