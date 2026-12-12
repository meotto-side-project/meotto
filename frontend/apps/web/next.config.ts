import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  // 실기기(Expo Go)는 PC의 사설 IP로 개발 서버에 접속한다. 허용하지 않으면 Next가 개발용 리소스를 막아 하이드레이션이 되지 않는다.
  allowedDevOrigins: ["192.168.*.*"],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
