"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  ExternalLink,
  FileText,
  History,
  Image as ImageIcon,
  Inbox,
  Landmark,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Navigation,
  Newspaper,
  PenTool,
  ScrollText,
  Settings,
  Share2,
  Shield,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";
import { COLLECTION_CONFIGS } from "@/lib/admin-schemas";
import { hasPermission, ROLE_LABELS, type AdminRole } from "@/lib/rbac";
import { Palette, Search, Video } from "lucide-react";
import { PartyEmblem } from "@/components/PartyEmblem";
import { ThemeManager } from "./ThemeManager";
import { SeoDashboard } from "./SeoDashboard";
import { HomepageManager } from "./HomepageManager";
import { HeroSlidesManager } from "./HeroSlidesManager";
import { CollectionManager } from "./CollectionManager";
import { MediaLibraryView } from "./MediaLibraryModal";
import { SettingsManager } from "./SettingsManager";
import { UsersManager } from "./UsersManager";
import { SecurityMonitor } from "./SecurityMonitor";

type ViewKey =
  | "dashboard"
  | "media_library"
  | "settings"
  | "users"
  | "theme"
  | "seo"
  | "homepage_manager"
  | "hero_slides"
  | "security_monitor"
  | keyof typeof COLLECTION_CONFIGS;

const NAV_GROUPS: Array<{
  title: string;
  items: Array<{ key: ViewKey; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: "Overview",
    items: [{ key: "dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Site Structure",
    items: [
      { key: "homepage_manager", label: "Homepage Manager", icon: LayoutTemplate },
      { key: "hero_slides", label: "Hero Slider", icon: ImageIcon },
      { key: "homepage_sections", label: "Homepage Sections", icon: LayoutTemplate },
      { key: "pages", label: "Pages & SEO", icon: FileText },
      { key: "menu_items", label: "Navigation Menu", icon: Navigation },
      { key: "statistics", label: "Statistics", icon: BarChart3 },
      { key: "theme", label: "Theme Colors", icon: Palette },
    ],
  },
  {
    title: "Movement & Vision",
    items: [
      { key: "ideologies", label: "Ideology Pillars", icon: Landmark },
      { key: "history_milestones", label: "History Timeline", icon: History },
      { key: "roadmap_phases", label: "Roadmap Phases", icon: Compass },
      { key: "manifesto_topics", label: "Manifesto Topics", icon: ScrollText },
    ],
  },
  {
    title: "Media & Press",
    items: [
      { key: "news_items", label: "News & Updates", icon: Newspaper },
      { key: "events", label: "Events & Gallery", icon: ImageIcon },
      { key: "videos", label: "Podcast Videos", icon: Video },
      { key: "media_library", label: "Media Library", icon: ImageIcon },
    ],
  },
  {
    title: "Publications",
    items: [
      { key: "books", label: "Books", icon: BookOpen },
      { key: "columns", label: "Columns & Authors", icon: PenTool },
      { key: "journal_issues", label: "United Times Issues", icon: FileText },
    ],
  },
  {
    title: "People & Inbox",
    items: [
      { key: "leadership_profiles", label: "Leadership Profiles", icon: Users },
      { key: "membership_applications", label: "Memberships", icon: UserCheck },
      { key: "contact_messages", label: "Contact Messages", icon: Inbox },
    ],
  },
  {
    title: "System",
    items: [
      { key: "social_links", label: "Social Links", icon: Share2 },
      { key: "settings", label: "Contact, Footer & SEO", icon: Settings },
      { key: "seo", label: "SEO Dashboard", icon: Search },
      { key: "users", label: "Admins & Roles", icon: Shield },
      { key: "audit_logs", label: "Audit Log", icon: Activity },
      { key: "security_monitor", label: "Live Security Monitoring", icon: Shield },
    ],
  },
];

interface DashboardStats {
  counts: Record<string, number>;
  recentLogs: Array<{
    id: number;
    userEmail: string;
    action: string;
    resource: string;
    resourceId: string;
    createdAt: string;
  }>;
}

export function AdminApp({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [active, setActive] = useState<ViewKey>("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    if (active === "dashboard") {
      fetch("/api/admin/dashboard")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data) setStats(data);
        });
    }
  }, [active]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const canSeeNav = (key: ViewKey) => {
    if (key === "dashboard") return true;
    if (key === "users") return hasPermission(user.role, "admin_users", "read");
    if (key === "audit_logs") return hasPermission(user.role, "audit_logs", "read");
    if (key === "security_monitor") return user.role === "super_admin";
    if (key === "hero_slides") return true;
    if (key === "media_library") return hasPermission(user.role, "media_assets", "read");
    if (key === "settings" || key === "theme" || key === "seo") return hasPermission(user.role, "site_settings", "read");
    return hasPermission(user.role, key, "read");
  };

  const currentHeading = (() => {
    if (active === "dashboard")
      return { title: "Editorial Dashboard", subtitle: "Manage all United Pakistan public pages, publications, media, and inbox submissions." };
    if (active === "homepage_manager")
      return { title: "Homepage Manager", subtitle: "Every homepage band in one place: show/hide, edit content and images, reorder, and add custom sections that appear on the site." };
    if (active === "hero_slides")
      return { title: "Hero Slider", subtitle: "Add, edit, remove and reorder homepage hero background slides and animated words." };
    if (active === "media_library")
      return { title: "Media Library", subtitle: "Upload images or PDFs, browse archive photography, and copy asset URLs." };
    if (active === "settings")
      return { title: "Contact, Footer & SEO Settings", subtitle: "Update global contact info, footer copy, and default SEO metadata." };
    if (active === "seo")
      return { title: "SEO Dashboard", subtitle: "Per-column search optimisation, meta previews, indexing checks and audited changes." };
    if (active === "theme")
      return { title: "Theme Colors", subtitle: "Choose black, white and two colours. Every change is saved and applied to the public site." };
    if (active === "users")
      return { title: "Admins & Role Permissions", subtitle: "Manage CMS accounts and role-based access control." };
    if (active === "security_monitor")
      return { title: "Live Security Monitoring", subtitle: "Review recent attack signals, failed admin logins and automatically blocked IP addresses." };
    const cfg = COLLECTION_CONFIGS[active];
    return { title: cfg?.title || active, subtitle: cfg?.subtitle || "" };
  })();

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--c-ink-deep)] text-white">
      <div className="h-[68px] px-5 border-b border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <PartyEmblem title="United Pakistan emblem" className="w-8 h-8 shrink-0" />
          <div className="leading-none">
            <div className="font-display text-lg font-bold tracking-wide text-white">
              United Pakistan
            </div>
            <div className="text-[9px] uppercase tracking-[0.24em] text-[var(--c-accent2-light)] mt-0.5">
              CMS Admin
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((i) => canSeeNav(i.key));
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              <div className="px-3 mb-1.5 text-[9px] font-bold uppercase tracking-[0.24em] text-[var(--c-brand)]/80">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = active === item.key;
                  const badge =
                    item.key === "membership_applications" && stats?.counts.newMemberships
                      ? stats.counts.newMemberships
                      : item.key === "contact_messages" && stats?.counts.unreadMessages
                        ? stats.counts.unreadMessages
                        : 0;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setActive(item.key);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-medium transition-colors border-l-2 text-left ${
                        isCurrent
                          ? "border-[var(--c-brand)] bg-[var(--c-ink)] text-white font-semibold"
                          : "border-transparent text-white/70 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className={`w-4 h-4 shrink-0 ${isCurrent ? "text-[var(--c-brand)]" : "opacity-75"}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {badge > 0 && (
                        <span className="px-1.5 py-0.5 bg-[var(--c-brand)] text-[var(--c-on-brand)] text-[10px] font-extrabold leading-none">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="text-xs font-semibold text-white truncate">{user.name}</div>
        <div className="text-[10px] uppercase tracking-[0.18em] text-[var(--c-accent2-light)] mt-0.5">
          {ROLE_LABELS[user.role as AdminRole] || user.role}
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 w-full flex items-center justify-center gap-2 py-2 border border-white/15 text-[11px] font-bold uppercase tracking-[0.18em] text-white/80 hover:text-white hover:border-[var(--c-brand)] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5 text-[var(--c-brand)]" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex overflow-hidden bg-[var(--c-paper)] text-[var(--c-text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen overflow-hidden">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-[90] flex">
          <div className="w-64 h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/55"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 h-screen flex flex-col overflow-hidden">
        <header className="h-[68px] min-h-[68px] shrink-0 bg-[var(--c-surface)] border-b border-[var(--c-hairline)] px-4 sm:px-8 flex items-center justify-between gap-4 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 text-[var(--c-text)]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)] truncate">
              United Pakistan · Content Management
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block px-2.5 py-1 bg-[var(--c-paper)] border border-[var(--c-hairline)] text-[10px] font-bold uppercase tracking-wider text-[var(--c-text)]">
              {ROLE_LABELS[user.role as AdminRole] || user.role}
            </span>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--c-text)] text-[var(--c-text)] text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-[var(--c-ink)] hover:text-white transition-colors"
            >
              <span>View Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8 max-w-[1440px] w-full mx-auto">
          <div className="mb-7">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--c-text)]">
              {currentHeading.title}
            </h1>
            <p className="text-sm text-[var(--c-muted)] mt-1">{currentHeading.subtitle}</p>
          </div>

          {active === "dashboard" && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Membership Apps", value: stats?.counts.memberships ?? "—", note: `${stats?.counts.newMemberships ?? 0} new`, target: "membership_applications" as ViewKey },
                  { label: "Contact Messages", value: stats?.counts.messages ?? "—", note: `${stats?.counts.unreadMessages ?? 0} unread`, target: "contact_messages" as ViewKey },
                  { label: "News & Updates", value: stats?.counts.news ?? "—", note: `${stats?.counts.draftNews ?? 0} drafts`, target: "news_items" as ViewKey },
                  { label: "Events & Gallery", value: stats?.counts.events ?? "—", note: "Published & drafts", target: "events" as ViewKey },
                  { label: "Books", value: stats?.counts.books ?? "—", note: "Movement library", target: "books" as ViewKey },
                  { label: "Opinion Columns", value: stats?.counts.columns ?? "—", note: `${stats?.counts.draftColumns ?? 0} drafts`, target: "columns" as ViewKey },
                  { label: "United Times", value: stats?.counts.issues ?? "—", note: "Quarterly issues", target: "journal_issues" as ViewKey },
                  { label: "Media Assets", value: stats?.counts.media ?? "—", note: "Images & PDFs", target: "media_library" as ViewKey },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={() => setActive(kpi.target)}
                    className="text-left bg-[var(--c-surface)] border border-[var(--c-hairline)] hover:border-[var(--c-brand)] p-5 transition-colors shadow-[0_4px_16px_rgba(11,11,11,0.03)]"
                  >
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--c-accent2-deep)]">
                      {kpi.label}
                    </div>
                    <div className="font-display text-4xl font-semibold text-[var(--c-text)] mt-2">
                      {kpi.value}
                    </div>
                    <div className="text-xs text-[var(--c-muted)] mt-1">{kpi.note}</div>
                  </button>
                ))}
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
                  <h2 className="font-display text-2xl font-semibold text-[var(--c-text)] mb-4">
                    Quick Access
                  </h2>
                  <div className="space-y-2">
                    {[
                      { key: "hero_slides" as ViewKey, label: "Manage Hero Slider" },
                      { key: "homepage_sections" as ViewKey, label: "Edit Homepage Sections" },
                      { key: "pages" as ViewKey, label: "Edit Inner Pages & SEO" },
                      { key: "manifesto_topics" as ViewKey, label: "Manage Manifesto Policies" },
                      { key: "ideologies" as ViewKey, label: "Manage Five Pillars" },
                      { key: "leadership_profiles" as ViewKey, label: "Update Working Bureau" },
                      { key: "menu_items" as ViewKey, label: "Edit Header & Footer Menu" },
                      { key: "settings" as ViewKey, label: "Contact, Footer & SEO Settings" },
                    ]
                      .filter((q) => canSeeNav(q.key))
                      .map((q) => (
                        <button
                          key={q.key}
                          type="button"
                          onClick={() => setActive(q.key)}
                          className="w-full text-left px-4 py-3 bg-[var(--c-paper)] hover:bg-[var(--c-ink)] hover:text-white border border-[var(--c-hairline)] text-xs font-bold uppercase tracking-[0.16em] text-[var(--c-text)] transition-colors flex items-center justify-between"
                        >
                          <span>{q.label}</span>
                          <span className="text-[var(--c-brand)]">→</span>
                        </button>
                      ))}
                  </div>
                </div>

                <div className="lg:col-span-7 bg-[var(--c-surface)] border border-[var(--c-hairline)] p-6">
                  <h2 className="font-display text-2xl font-semibold text-[var(--c-text)] mb-4">
                    Recent Activity
                  </h2>
                  {!stats?.recentLogs?.length ? (
                    <p className="text-sm text-[var(--c-muted)]">No recent audit events recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-[var(--c-paper-alt)]">
                      {stats.recentLogs.map((log) => (
                        <div key={log.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                          <div className="min-w-0">
                            <span className="font-bold text-[var(--c-text)]">{log.userEmail}</span>{" "}
                            <span className="px-1.5 py-0.5 bg-[var(--c-paper)] border border-[var(--c-hairline)] uppercase text-[10px] font-bold text-[var(--c-accent2-deep)] mx-1">
                              {log.action}
                            </span>
                            <span className="text-[var(--c-muted)]">
                              {log.resource} {log.resourceId ? `#${log.resourceId}` : ""}
                            </span>
                          </div>
                          <span className="text-[11px] text-[var(--c-muted)] shrink-0">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {active === "media_library" && (
            <MediaLibraryView
              canUpload={hasPermission(user.role, "media_assets", "create")}
              canDelete={hasPermission(user.role, "media_assets", "delete")}
            />
          )}

          {active === "settings" && (
            <SettingsManager canEdit={hasPermission(user.role, "site_settings", "update")} />
          )}

          {active === "homepage_manager" && (
            <HomepageManager canEdit={hasPermission(user.role, "homepage_sections", "update")} canEditHeroSlides={hasPermission(user.role, "site_settings", "update")} onEditHeroSlides={() => setActive("hero_slides")} />
          )}

          {active === "hero_slides" && (
            <HeroSlidesManager canEdit={hasPermission(user.role, "site_settings", "update")} />
          )}

          {active === "seo" && (
            <SeoDashboard canEdit={hasPermission(user.role, "columns", "update")} />
          )}

          {active === "theme" && (
            <ThemeManager canEdit={hasPermission(user.role, "site_settings", "update")} />
          )}

          {active === "users" && (
            <UsersManager currentUserRole={user.role} currentUserId={user.id} />
          )}

          {active === "security_monitor" && user.role === "super_admin" && (
            <SecurityMonitor />
          )}

          {active in COLLECTION_CONFIGS && (
            <CollectionManager
              key={active}
              config={COLLECTION_CONFIGS[active]}
              userRole={user.role}
            />
          )}
        </main>
      </div>
    </div>
  );
}
