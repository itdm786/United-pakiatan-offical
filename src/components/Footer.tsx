import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { NavGroup } from "@/lib/cms-data";
import { PartyEmblem } from "./PartyEmblem";
import { SocialIcon } from "./SocialIcon";

interface FooterProps {
  footerSettings: {
    brand: string;
    description: string;
    copyright: string;
    tagline: string;
    backgroundImage?: string;
    backgroundMode?: "photo" | "tint";
  };
  contactSettings: {
    email: string;
    phone: string;
    locationShort: string;
  };
  groups: NavGroup[];
  logoUrl?: string;
  socials: Array<{ id: number; platform: string; label: string; url: string }>;
}

export function Footer({ footerSettings, contactSettings, groups, socials, logoUrl }: FooterProps) {
  const telHref = `tel:${contactSettings.phone.replace(/[^+\d]/g, "")}`;
  const artwork = footerSettings.backgroundImage || "/images/footer-sunset.jpg";

  return (
    <footer className="footer-shell relative overflow-hidden rounded-[28px] mx-4 mb-4 mt-10 sm:mx-7 sm:mb-6 sm:mt-14 bg-[var(--c-ink-deep)] text-white border border-[var(--c-brand)]/35">
      {/* Revolutionary artwork: white-on-black art is tinted with the brand colour. */}
      <div
        className={`footer-art ${footerSettings.backgroundMode === "tint" ? "footer-art--tint" : ""}`}
        aria-hidden="true"
        data-testid="footer-art"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={artwork} alt="" loading="lazy" decoding="async" className="no-grayscale footer-photo" />
      </div>

      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 pt-16 pb-12 sm:pt-24 sm:pb-14 [text-shadow:0_1px_12px_rgba(0,0,0,0.8)]">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-x-6 gap-y-10 sm:gap-x-8 lg:gap-10 pb-14 xl:pr-[18%]">
          <div className="col-span-2 lg:col-span-2 pr-4 text-center sm:text-start">
            <Link href="/" className="inline-flex items-center gap-3 mb-5 mx-auto sm:mx-0 group">
              {logoUrl ? (
                <img src={logoUrl} alt={`${footerSettings.brand} logo`} loading="lazy" className="w-12 h-12 object-contain shrink-0 transition-transform duration-300 group-hover:scale-[1.05]" style={{ filter: "brightness(0) saturate(100%) invert(13%) sepia(96%) saturate(7494%) hue-rotate(355deg) brightness(92%) contrast(115%)" }} />
              ) : (
                <PartyEmblem title="United Pakistan emblem" className="w-12 h-12 shrink-0 transition-transform duration-300 group-hover:scale-[1.05]" />
              )}
              <div className="flex flex-col leading-none">
                <span
                  data-no-translate
                  className="brand-wordmark font-display text-2xl font-bold tracking-[0.04em] text-white"
                >
                  {footerSettings.brand}
                </span>
                <span className="text-[9px] uppercase tracking-[0.28em] text-[var(--c-brand-ink)] font-semibold mt-1">
                  Est. 2015
                </span>
              </div>
            </Link>
            <p className="text-sm text-white/75 leading-relaxed max-w-sm mx-auto sm:mx-0">
              {footerSettings.description}
            </p>
            <div className="flex items-center flex-wrap justify-center sm:justify-start gap-2.5 mt-6">
              {socials.map((s) => (
                <a
                  key={s.id}
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${s.label} in a new tab`}
                  className="w-9 h-9 border border-white/20 bg-black/30 flex items-center justify-center text-white/80 hover:text-[var(--c-on-brand)] hover:bg-[var(--c-brand)] hover:border-[var(--c-brand)] transition-colors"
                >
                  <SocialIcon platform={s.platform} className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {groups.map((group) => (
            <div key={group.groupKey} className="text-center sm:text-start">
              <h4 className="inline-block text-[11px] font-bold uppercase tracking-[0.22em] text-white mb-4 pb-1.5 border-b-2 border-[var(--c-brand)]">
                {group.groupLabel}
              </h4>
              <ul className="space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      className="text-sm text-white/80 hover:text-white transition-colors inline-flex items-center gap-1.5"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/15" />
        <div className="py-7 border-b border-white/15 flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-4 sm:gap-10 text-center sm:text-start text-sm text-white/80">
          <a
            href={`mailto:${contactSettings.email}`}
            className="inline-flex items-center gap-2.5 hover:text-white transition-colors"
          >
            <Mail className="w-4 h-4 text-[var(--c-brand-ink)] shrink-0" />
            <span>{contactSettings.email}</span>
          </a>
          <a
            href={telHref}
            className="inline-flex items-center gap-2.5 hover:text-white transition-colors"
          >
            <Phone className="w-4 h-4 text-[var(--c-brand-ink)] shrink-0" />
            <span>{contactSettings.phone}</span>
          </a>
          <div className="inline-flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[var(--c-brand-ink)] shrink-0" />
            <span>{contactSettings.locationShort}</span>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-between gap-3 text-center text-xs text-white/70">
          <p>{footerSettings.copyright}</p>
          <p className="italic font-display text-sm text-white/90">
            {footerSettings.tagline}
          </p>
        </div>
      </div>
    </footer>
  );
}
