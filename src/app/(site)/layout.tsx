import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { getPublishedStats, getShellData, getSiteTheme } from "@/lib/cms-data";
import { SiteShell, type SiteMode } from "@/components/SiteShell";
import { SiteProvider } from "@/components/SiteContext";
import { LanguageProvider } from "@/components/LanguageProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { SitePreloader } from "@/components/SitePreloader";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [{ settings, headerMenu, footerMenu, socials }, theme, cookieStore, stats] = await Promise.all([
    getShellData(),
    getSiteTheme(),
    cookies(),
    getPublishedStats("home"),
  ]);

  const brand = (settings.brand || {}) as Record<string, string>;
  const contact = (settings.contact || {}) as Record<string, string>;
  const footer = (settings.footer || {}) as Record<string, string>;

  // A visitor's own choice wins; otherwise use the default chosen in the admin panel.
  const saved = cookieStore.get("up_mode")?.value;
  const initialMode: SiteMode = saved === "dark" || saved === "light" ? saved : theme.defaultMode;

  return (
    <SiteShell initialMode={initialMode}>
      <SiteProvider>
        <LanguageProvider>
          <SitePreloader logoUrl={brand.logoUrl || ""} enabled={brand.preloaderEnabled !== "false"} />
          <div className="min-h-screen flex flex-col">
            <Navbar brandName={brand.siteName || "United Pakistan"} groups={headerMenu} logoUrl={brand.logoUrl || ""} />
            <main className="flex-1">{children}</main>
            <AnnouncementBar
              items={stats.map((stat) => ({ id: stat.id, value: stat.value, label: stat.label }))}
            />
            <Footer
              footerSettings={{
                brand: footer.brand || brand.siteName || "United Pakistan",
                description:
                  footer.description ||
                  "A movement for justice, equality, and systemic reform. The voice of the voiceless — united for a new Pakistan.",
                copyright: footer.copyright || "© 2026 United Pakistan. All Rights Reserved.",
                tagline:
                  footer.tagline || "A movement for justice, equality, and systemic reform.",
                backgroundImage: footer.backgroundImage || "",
                backgroundMode: footer.backgroundMode === "tint" ? "tint" : "photo",
              }}
              contactSettings={{
                email: contact.email || "info@unitedpakistan.pk",
                phone: contact.phone || "+92-51-1234-5678",
                locationShort: contact.locationShort || "Islamabad, Pakistan",
              }}
              groups={footerMenu}
              logoUrl={brand.logoUrl || ""}
              socials={socials}
            />
          </div>
        </LanguageProvider>
      </SiteProvider>
    </SiteShell>
  );
}
