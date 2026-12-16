import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import type { CSSProperties, ReactNode } from "react";
import { currentAccount } from "@/server/auth/account";
import { APPEARANCE_COOKIE, DEFAULT_APPEARANCE } from "@/shared/appearance/model";
import { normalizeAppearance } from "@/shared/appearance/schema";
import { AppearanceProvider } from "@/client/appearance/provider";
import { QueryProvider } from "@/client/query-provider";
import { WorkspaceBackground } from "@/components/foundation/background";
import { PwaController } from "@/components/pwa/pwa-controller";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/layouts/shell.css";
import "@/styles/components.css";
import "@/styles/surfaces.css";
import "@/styles/controls.css";
import "@/styles/layouts/auth.css";
import "@/styles/layouts/responsive.css";
import "@/styles/modules/schedule.css";

const inter = localFont({
  src: "../assets/fonts/InterVariable.woff2",
  variable: "--font-inter",
  display: "swap",
  weight: "100 900",
  fallback: ["Arial", "sans-serif"],
});
export const metadata: Metadata = {
  title: { default: "Fyura · Your personal workspace", template: "%s · Fyura" },
  description:
    "A clearer space for your everyday. A personal workspace for your days, projects, and next steps.",
  robots: { index: false, follow: false },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Fyura",
  },
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f3fc" },
    { media: "(prefers-color-scheme: dark)", color: "#101522" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const [jar, account] = await Promise.all([cookies(), currentAccount()]);
  let local = { ...DEFAULT_APPEARANCE } as ReturnType<typeof normalizeAppearance>;
  try {
    const cookie = jar.get(APPEARANCE_COOKIE)?.value;
    if (cookie && cookie.length < 2000)
      local = normalizeAppearance(JSON.parse(decodeURIComponent(cookie)));
  } catch {
    /* An invalid appearance cookie falls back to safe defaults. */
  }
  const initial = account?.appearance ?? local;
  return (
    <html
      lang="en"
      className={inter.variable}
      data-mode={initial.themeMode === "dark" ? "dark" : "light"}
      data-theme-mode={initial.themeMode}
      data-background={initial.backgroundStyle}
      data-font={initial.fontFamily}
      data-scale={initial.fontScale}
      data-density={initial.density}
      data-reduced-motion={String(initial.reduceMotion)}
      data-opaque={String(initial.reduceTransparency)}
      style={{ "--custom-background": initial.backgroundColor } as CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script
          nonce={requestHeaders.get("x-nonce") ?? undefined}
          dangerouslySetInnerHTML={{
            __html:
              "if(document.documentElement.dataset.themeMode==='system'){document.documentElement.dataset.mode=matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}",
          }}
        />
      </head>
      <body>
        <QueryProvider>
          <AppearanceProvider initial={initial} canPersist={!!account}>
            <WorkspaceBackground />
            <PwaController />
            {children}
          </AppearanceProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
