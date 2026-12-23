import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { DEFAULT_THEME, normalizeTheme, type SiteTheme } from "./theme";
import {
  siteSettings,
  menuItems,
  homepageSections,
  pages,
  statistics,
  ideologies,
  historyMilestones,
  roadmapPhases,
  manifestoTopics,
  newsItems,
  events,
  books,
  columns,
  journalIssues,
  leadershipProfiles,
  socialLinks,
  videos,
} from "@/db/schema";

export interface NavGroup {
  groupKey: string;
  groupLabel: string;
  groupOrder: number;
  items: Array<{ id: number; label: string; href: string; description: string }>;
}

export async function getSiteSettingsMap(): Promise<Record<string, Record<string, unknown>>> {
  const rows = await db.select().from(siteSettings);
  const map: Record<string, Record<string, unknown>> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export async function getMenuGroups(location: "header" | "footer"): Promise<NavGroup[]> {
  const rows = await db
    .select()
    .from(menuItems)
    .where(and(eq(menuItems.location, location), eq(menuItems.isVisible, true)))
    .orderBy(asc(menuItems.groupOrder), asc(menuItems.sortOrder));

  const grouped = new Map<string, NavGroup>();
  for (const r of rows) {
    if (!grouped.has(r.groupKey)) {
      grouped.set(r.groupKey, {
        groupKey: r.groupKey,
        groupLabel: r.groupLabel,
        groupOrder: r.groupOrder,
        items: [],
      });
    }
    grouped.get(r.groupKey)!.items.push({ id: r.id, label: r.label, href: r.href, description: r.description });
  }
  return [...grouped.values()].sort((a, b) => a.groupOrder - b.groupOrder);
}

export async function getShellData() {
  const [settings, headerMenu, footerMenu, socials] = await Promise.all([
    getSiteSettingsMap(),
    getMenuGroups("header"),
    getMenuGroups("footer"),
    db.select().from(socialLinks).where(eq(socialLinks.isVisible, true)).orderBy(asc(socialLinks.sortOrder)),
  ]);
  return {
    settings,
    headerMenu,
    footerMenu,
    socials,
  };
}

export async function getHomepageData() {
  const [
    sectionsRows,
    homeStats,
    ideologyRows,
    milestoneRows,
    roadmapRows,
    manifestoRows,
    newsRows,
    eventRows,
    bookRows,
    columnRows,
    issueRows,
    leaderRows,
  ] = await Promise.all([
    db.select().from(homepageSections).where(eq(homepageSections.status, "published")).orderBy(asc(homepageSections.sortOrder)),
    db.select().from(statistics).where(and(eq(statistics.scope, "home"), eq(statistics.status, "published"))).orderBy(asc(statistics.sortOrder)),
    db.select().from(ideologies).where(eq(ideologies.status, "published")).orderBy(asc(ideologies.sortOrder)),
    db.select().from(historyMilestones).where(and(eq(historyMilestones.status, "published"), eq(historyMilestones.isFeaturedHome, true))).orderBy(asc(historyMilestones.sortOrder)),
    db.select().from(roadmapPhases).where(eq(roadmapPhases.status, "published")).orderBy(asc(roadmapPhases.sortOrder)),
    db.select().from(manifestoTopics).where(eq(manifestoTopics.status, "published")).orderBy(asc(manifestoTopics.sortOrder)),
    db.select().from(newsItems).where(and(eq(newsItems.status, "published"), eq(newsItems.isFeaturedHome, true))).orderBy(asc(newsItems.sortOrder)).limit(4),
    db.select().from(events).where(and(eq(events.status, "published"), eq(events.isFeaturedHome, true))).orderBy(asc(events.sortOrder)).limit(4),
    db.select().from(books).where(eq(books.status, "published")).orderBy(asc(books.sortOrder), desc(books.id)).limit(12),
    db.select().from(columns).where(and(eq(columns.status, "published"), eq(columns.isFeaturedHome, true))).orderBy(asc(columns.sortOrder)).limit(3),
    db.select().from(journalIssues).where(eq(journalIssues.status, "published")).orderBy(desc(journalIssues.issueNumber)).limit(6),
    db.select().from(leadershipProfiles).where(and(eq(leadershipProfiles.status, "published"), eq(leadershipProfiles.isFeaturedHome, true))).orderBy(asc(leadershipProfiles.sortOrder)).limit(4),
  ]);

  const homeVideos = (await getPublishedVideos()).filter((v) => v.isFeaturedHome).slice(0, 40);

  const sections: Record<string, (typeof sectionsRows)[number]> = {};
  for (const s of sectionsRows) sections[s.sectionKey] = s;

  return {
    sections,
    homeStats,
    ideologies: ideologyRows,
    milestones: milestoneRows,
    roadmap: roadmapRows,
    manifesto: manifestoRows,
    news: newsRows,
    events: eventRows,
    books: bookRows,
    columns: columnRows,
    issues: issueRows,
    leaders: leaderRows,
    videos: homeVideos,
  };
}

export async function getPageBySlug(slug: string) {
  const rows = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.status, "published")))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPublishedStats(scope: "home" | "about" | "gallery") {
  return db
    .select()
    .from(statistics)
    .where(and(eq(statistics.scope, scope), eq(statistics.status, "published")))
    .orderBy(asc(statistics.sortOrder));
}

export async function getPublishedIdeologies() {
  return db.select().from(ideologies).where(eq(ideologies.status, "published")).orderBy(asc(ideologies.sortOrder));
}

export async function getPublishedHistory() {
  return db.select().from(historyMilestones).where(eq(historyMilestones.status, "published")).orderBy(asc(historyMilestones.sortOrder));
}

export async function getPublishedRoadmap() {
  return db.select().from(roadmapPhases).where(eq(roadmapPhases.status, "published")).orderBy(asc(roadmapPhases.sortOrder));
}

export async function getPublishedManifesto() {
  return db.select().from(manifestoTopics).where(eq(manifestoTopics.status, "published")).orderBy(asc(manifestoTopics.sortOrder));
}

export async function getPublishedNews() {
  return db.select().from(newsItems).where(eq(newsItems.status, "published")).orderBy(asc(newsItems.sortOrder), desc(newsItems.id));
}

export async function getPublishedEvents() {
  return db.select().from(events).where(eq(events.status, "published")).orderBy(asc(events.sortOrder), desc(events.id));
}

export async function getPublishedBooks() {
  return db.select().from(books).where(eq(books.status, "published")).orderBy(asc(books.sortOrder), desc(books.id));
}

export async function getPublishedColumns() {
  return db.select().from(columns).where(eq(columns.status, "published")).orderBy(asc(columns.sortOrder), desc(columns.id));
}

export async function getPublishedIssues() {
  return db.select().from(journalIssues).where(eq(journalIssues.status, "published")).orderBy(desc(journalIssues.issueNumber));
}

export async function getPublishedLeadership() {
  return db.select().from(leadershipProfiles).where(eq(leadershipProfiles.status, "published")).orderBy(asc(leadershipProfiles.sortOrder));
}

export async function getVisibleSocialLinks() {
  return db.select().from(socialLinks).where(eq(socialLinks.isVisible, true)).orderBy(asc(socialLinks.sortOrder));
}

/** Live site colours from the CMS, read once per request. */
export const getSiteTheme = cache(async (): Promise<SiteTheme> => {
  try {
    const rows = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, "theme"))
      .limit(1);
    return normalizeTheme(rows[0]?.value);
  } catch {
    return DEFAULT_THEME;
  }
});

/** Published podcast videos, with each leader's portrait resolved from Leadership Profiles. */
export async function getPublishedVideos() {
  const [rows, leaders] = await Promise.all([
    db
      .select()
      .from(videos)
      .where(eq(videos.status, "published"))
      .orderBy(asc(videos.sortOrder), desc(videos.id)),
    db
      .select({ name: leadershipProfiles.name, photo: leadershipProfiles.photoUrl })
      .from(leadershipProfiles),
  ]);
  const photos = new Map(leaders.map((l) => [l.name.trim().toLowerCase(), l.photo]));
  return rows.map((video) => ({
    ...video,
    leaderPhoto:
      video.leaderPhotoUrl || photos.get(video.leaderName.trim().toLowerCase()) || "",
  }));
}
