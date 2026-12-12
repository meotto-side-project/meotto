import { networkInterfaces } from "node:os";

import type { NextConfig } from "next";

// "192.168.*.*" 같은 와일드카드는 점 단위 비교라 "192.168.attacker.com"도 통과하므로 이 PC의 IPv4만 허용한다.
const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((net) => net?.family === "IPv4" && !net.internal)
  .map((net) => net?.address)
  .filter((address): address is string => Boolean(address));

const nextConfig: NextConfig = {
  agentRules: false,
  // 실기기(Expo Go)는 PC의 사설 IP로 개발 서버에 접속한다. 허용하지 않으면 Next가 개발용 리소스를 막아 하이드레이션이 되지 않는다.
  allowedDevOrigins: lanAddresses,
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
