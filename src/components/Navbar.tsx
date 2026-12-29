"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import type { NavGroup } from "@/lib/cms-data";
import { PartyEmblem } from "./PartyEmblem";
import { useSite } from "./SiteContext";
import { LanguageSwitch } from "./LanguageSwitch";
import { ModeToggle } from "./ModeToggle";

interface NavbarProps {
  brandName: string;
  groups: NavGroup[];
  logoUrl?: string;
}

export function Navbar({ brandName, groups, logoUrl }: NavbarProps) {
  const pathname = usePathname();
  const { openJoinModal } = useSite();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>("about");
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setOpenGroup(null);
    setMobileOpen(false);
  }

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenGroup(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const isItemActive = (href: string) => {
    if (href === "/") return pathname === "/";
    const base = "/" + href.split("/")[1];
    return pathname === href || pathname.startsWith(base + "/");
  };

  const isGroupActive = (group: NavGroup) => group.items.some((i) => isItemActive(i.href));

  const handleEnter = (key: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenGroup(key);
  };

  const handleLeave = () => {
    closeTimer.current = setTimeout(() => setOpenGroup(null), 140);
  };

  const transparent = isHome && !scrolled && !mobileOpen && !openGroup;

  return (
    <header
      ref={navRef}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        transparent
          ? "bg-gradient-to-b from-[var(--c-ink-deep)]/85 via-[var(--c-ink-deep)]/50 to-transparent border-b border-white/10"
          : "bg-white/95 backdrop-blur-md border-b border-[var(--c-hairline)] shadow-[0_2px_20px_rgba(11,11,11,0.06)]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[74px] gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 group shrink-0 whitespace-nowrap min-w-0"
            data-testid="nav-logo"
          >
            {logoUrl ? (
              <img src={logoUrl} alt={`${brandName} logo`} className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 transition-transform duration-300 group-hover:scale-[1.04] max-sm:w-9 max-sm:h-9 max-[350px]:hidden" style={{ filter: "brightness(0) saturate(100%) invert(13%) sepia(96%) saturate(7494%) hue-rotate(355deg) brightness(92%) contrast(115%)" }} />
            ) : (
              <PartyEmblem
                title="United Pakistan emblem"
                className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 transition-transform duration-300 group-hover:scale-[1.04] max-sm:w-9 max-sm:h-9 max-[350px]:hidden"
              />
            )}
            <div className="flex flex-col leading-none">
              <span
                data-no-translate
                className={`brand-wordmark font-display text-lg min-[420px]:text-xl sm:text-2xl font-bold tracking-[0.04em] transition-colors whitespace-nowrap ${
                  transparent ? "text-white" : "text-[var(--c-text)]"
                }`}
              >
                {brandName}
              </span>
              <span
                className={`text-[9px] uppercase tracking-[0.28em] font-semibold mt-0.5 whitespace-nowrap ${
                  transparent ? "text-[var(--c-accent2-light)]" : "text-[var(--c-accent2-deep)]"
                }`}
              >
                Est. 2015
              </span>
            </div>
          </Link>

          {/* Desktop Navigation — 5 groups as specified */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2 relative" aria-label="Primary navigation">
            <div className="nav-magic-sparkles" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            {groups.map((group) => {
              const active = isGroupActive(group);
              const isOpen = openGroup === group.groupKey;
              return (
                <div
                  key={group.groupKey}
                  className="relative"
                  onMouseEnter={() => handleEnter(group.groupKey)}
                  onMouseLeave={handleLeave}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="true"
                    onClick={() => setOpenGroup(isOpen ? null : group.groupKey)}
                    className={`nav-magic ${active ? "nav-magic--active" : ""} flex items-center gap-1.5 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.18em] transition-colors whitespace-nowrap shrink-0 relative ${
                      transparent
                        ? active || isOpen
                          ? "text-[var(--c-accent2-light)]"
                          : "text-white/90 hover:text-[var(--c-accent2-light)]"
                        : active || isOpen
                          ? "text-[var(--c-text)]"
                          : "text-[var(--c-muted)] hover:text-[var(--c-text)]"
                    }`}
                  >
                    {group.groupLabel}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-[var(--c-brand)]" : "opacity-75"
                      }`}
                    />
                    {(active || isOpen) && (
                      <span
                        key={pathname}
                        className="menu-underline absolute bottom-0 left-4 right-4 h-[2px] bg-[var(--c-brand)]"
                      />
                    )}
                    {active && (
                      <span
                        key={`bubble-${pathname}`}
                        className="menu-bubble"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {isOpen && (
                    <div
                      className="absolute top-full left-0 pt-2 w-72 z-50"
                      role="menu"
                    >
                      <div className="bg-[var(--c-surface)] border border-[var(--c-hairline)] shadow-[0_18px_45px_rgba(11,11,11,0.14)] py-2">
                        <div className="px-4 py-1.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[var(--c-accent2-deep)] border-b border-[var(--c-paper-alt)] mb-1">
                          {group.groupLabel}
                        </div>
                        {group.items.map((item) => {
                          const itemActive = isItemActive(item.href);
                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              role="menuitem"
                              className={`nav-magic flex flex-col gap-0.5 px-4 py-2.5 text-[12px] font-semibold tracking-[0.04em] transition-colors border-l-2 ${
                                itemActive
                                  ? "border-[var(--c-brand)] bg-[var(--c-paper)] text-[var(--c-text)]"
                                  : "border-transparent text-[var(--c-muted)] hover:bg-[var(--c-paper)] hover:text-[var(--c-text)] hover:border-[var(--c-brand)]/60"
                              }`}
                            >
                              <span>{item.label}</span>
                              {item.description && (
                                <span className="text-[10px] font-medium normal-case tracking-normal text-[var(--c-muted)] opacity-80">
                                  {item.description}
                                </span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Desktop Right CTA */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <ModeToggle variant={transparent ? "light" : "default"} />
            <LanguageSwitch variant={transparent ? "light" : "default"} />
            <button
              type="button"
              onClick={() => openJoinModal("Join the Movement")}
              data-testid="btn-join-nav"
              className={`px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.2em] transition-all duration-200 whitespace-nowrap shrink-0 border ${
                transparent
                  ? "bg-[var(--c-brand)] text-white border-[var(--c-brand)] hover:bg-[var(--c-accent2-deep)]"
                  : "bg-[var(--c-ink)] text-white border-[var(--c-text)] hover:bg-[var(--c-brand)] hover:border-[var(--c-brand)]"
              }`}
            >
              Join Now
            </button>
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <ModeToggle variant={transparent ? "light" : "default"} compact />
            <LanguageSwitch variant={transparent ? "light" : "default"} compact />
            <button
              type="button"
              onClick={() => openJoinModal("Join the Movement")}
              className={`hidden sm:inline-flex px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.16em] whitespace-nowrap shrink-0 ${
                transparent
                  ? "bg-[var(--c-brand)] text-white"
                  : "bg-[var(--c-ink)] text-white"
              }`}
            >
              Join Now
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className={`p-1.5 transition-colors ${
                transparent ? "text-white" : "text-[var(--c-text)]"
              }`}
              data-testid="mobile-menu-toggle"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[var(--c-surface)] border-t border-[var(--c-hairline)] max-h-[calc(100vh-74px)] overflow-y-auto shadow-xl">
          <div className="px-5 py-4 divide-y divide-[var(--c-paper-alt)]">
            {groups.map((group) => {
              const expanded = mobileExpanded === group.groupKey;
              return (
                <div key={group.groupKey} className="py-2">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileExpanded(expanded ? null : group.groupKey)
                    }
                    className="w-full flex items-center justify-between py-2.5 text-left"
                  >
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-text)]">
                      {group.groupLabel}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[var(--c-brand)] transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="pl-3 pb-2 space-y-1 border-l border-[var(--c-brand)]/50 ml-1">
                      {group.items.map((item) => (
                        <Link
                          key={item.id}
                          href={item.href}
                          className={`block py-2 px-3 text-sm font-medium transition-colors ${
                            isItemActive(item.href)
                              ? "text-[var(--c-text)] font-semibold bg-[var(--c-paper)]"
                              : "text-[var(--c-muted)] hover:text-[var(--c-text)]"
                          }`}
                        >
                          {item.label}
                          {item.description && (
                            <span className="block text-[11px] font-normal text-[var(--c-muted)] opacity-80 mt-0.5">
                              {item.description}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div className="pt-4 pb-2">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--c-hairline)]">
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-muted)]">
                  Language / <span className="font-urdu normal-case">زبان</span>
                </span>
                <div className="flex items-center gap-2">
                  <ModeToggle />
                  <LanguageSwitch />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openJoinModal("Join the Movement");
                }}
                className="w-full py-3.5 bg-[var(--c-ink)] text-white text-xs font-bold uppercase tracking-[0.2em]"
              >
                Join Now
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
