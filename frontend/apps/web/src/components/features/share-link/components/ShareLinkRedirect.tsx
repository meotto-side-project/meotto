"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

interface ShareLinkRedirectProps {
  to: string;
}

// 서버 redirect()는 크롤러 UA에 307을 주어 OG 메타를 읽지 못하게 하므로 클라이언트에서 이동한다.
const ShareLinkRedirect = ({ to }: ShareLinkRedirectProps) => {
  const router = useRouter();

  useEffect(() => {
    router.replace(to);
  }, [router, to]);

  return null;
};

export default ShareLinkRedirect;
