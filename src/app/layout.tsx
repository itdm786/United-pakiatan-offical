import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Anton, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteTheme, getSiteSettingsMap } from "@/lib/cms-data";
import { deriveTokens, tokensToCss } from "@/lib/theme";
import "./globals.css";

const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  style: "normal",
  variable: "--font-anton",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "United Pakistan — Power to the People",
  description:
    "United Pakistan is a mass movement for justice, equality, and systemic reform. Join 2 million Pakistanis demanding a government that truly serves its people.",
};

export const dynamic = "force-dynamic";

export async function generateViewport(): Promise<Viewport> {
  const theme = await getSiteTheme();
  return { themeColor: theme.base };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Colours chosen in the admin panel are injected server-side, so the first
  // paint already uses the saved theme. The dark palette is scoped to the
  // public site wrapper, so the admin panel is never affected by it.
  const [theme, settings] = await Promise.all([getSiteTheme(), getSiteSettingsMap()]);
  const brand = (settings.brand || {}) as Record<string, string>;
  const light = deriveTokens(theme, "light");
  const dark = deriveTokens(theme, "dark");
  const css =
    `:root{${tokensToCss(light)}}` +
    `.up-site[data-mode="dark"]{${tokensToCss(dark)}}` +
    `html:has(.up-site[data-mode="dark"]),body:has(.up-site[data-mode="dark"]){background-color:${dark.paper};color:${dark.text}}`;

  return (
    <html lang="en" className={`${anton.variable} ${cormorant.variable} ${jakarta.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "try{if(sessionStorage.getItem('up_splash_seen')==='1'){document.documentElement.classList.add('up-splash-seen');}}catch(e){}",
          }}
        />
        <style id="up-theme" dangerouslySetInnerHTML={{ __html: css }} />
        {brand.faviconUrl ? <link rel="icon" href={brand.faviconUrl} /> : null}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400..700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[var(--c-paper)] text-[var(--c-text)] antialiased selection:bg-[var(--c-ink)] selection:text-[var(--c-on-ink)]">
        {children}
      </body>
    </html>
  );
}
