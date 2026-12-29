import { type NextRequest, NextResponse } from "next/server";

import { resolveShareLink } from "@/components/features/share-link/utils/resolveShareLink";

// 공유 링크 진입(/s/{token})과 그 뒤 비회원 토마토 보내기 화면(/send-stamp/guest/{token}) 모두 같은 토큰을 확인한다.
const SHARE_LINK_PATH = /^\/(?:s|send-stamp\/guest)\/([^/]+)\/?$/;

function decodeToken(encoded: string): string | null {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

async function resolveOrNull(token: string) {
  try {
    return await resolveShareLink(token);
  } catch {
    return null;
  }
}

// 페이지는 스트리밍으로 렌더링되어 notFound()로는 404 상태를 줄 수 없다.
// 유효하지 않은 토큰은 렌더링 전에 여기서 404로 응답한다. 서버 오류(5xx)와 네트워크 실패도 404로 처리한다.
export async function proxy(request: NextRequest) {
  const match = SHARE_LINK_PATH.exec(request.nextUrl.pathname);
  if (!match) {
    return NextResponse.next();
  }

  const token = decodeToken(match[1]);
  const receiver = token === null ? null : await resolveOrNull(token);
  if (!receiver) {
    return NextResponse.rewrite(new URL("/share-link-not-found", request.url), {
      status: 404,
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/s/:token", "/send-stamp/guest/:token"],
};
