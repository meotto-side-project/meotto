import "./globals.css";

import type { Metadata } from "next";

import { AUTH_STATE_BOOTSTRAP_SCRIPT } from "@/lib/bridge/authStateBootstrapScript";
import { poppins } from "@/lib/fonts";

import Providers from "./providers";

export const metadata: Metadata = {
  title: "멋토",
  description: "토마토 도장으로 전하는 마음",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={poppins.variable}>
      <head>
        {/* next/script beforeInteractive 인라인은 App Router에서 Next 런타임이 받아 실행하므로, 파싱 중 바로 실행되는 일반 script로 둔다. */}
        <script
          id="meotto-auth-state-bootstrap"
          dangerouslySetInnerHTML={{ __html: AUTH_STATE_BOOTSTRAP_SCRIPT }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
