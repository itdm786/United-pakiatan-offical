import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { count, eq, sql } from "drizzle-orm";
import { db } from "./index";
import { DEFAULT_THEME } from "../lib/theme";
import {
  adminUsers,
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
  mediaAssets,
  videos,
} from "./schema";

type BiText = { en: string; ur?: string };
const en = (v: BiText | string | undefined): string => {
  if (!v) return "";
  if (typeof v === "string") return v;
  return v.en ?? "";
};

function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface OriginalData {
  EN_DICT: {
    home: {
      hero: { badge: string; title: { main: string; accent: string }; subtitle: string; cta: { primary: string; secondary: string } };
      sections: Record<string, { tag: string; heading: string; accent: string; body?: string; summary?: string; link: string; items?: Array<{ year: string; title: string }> }>;
      cta: { tag: string; heading: string; accent: string; body: string; primary: string; secondary: string };
    };
    pages: {
      about: {
        heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string;
        whyTag: string; whyHeading: string; whyAccent: string;
        whyP1: string; whyP2: string; whyP3: string;
        founded: string; foundedDesc: string; members: string; membersDesc: string;
        chaptersLabel: string; chaptersDesc: string;
        valuesTag: string; valuesHeading: string; valuesAccent: string;
        values: Array<{ title: string; desc: string }>;
        quote: string; quoteSource: string;
        ctaHeading: string; ctaAccent: string; ctaBody: string; ctaJoin: string; ctaIdeologies: string;
      };
      history: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string };
      roadmap: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; activeNow: string; keyGoals: string; progress: string; target: string; timeline: string };
      ideologies: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; corePrinciples: string; previous: string; next: string };
      manifesto: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; target: string };
      news: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; socialTag: string; socialHeading: string; socialAccent: string; eventsTag: string; eventsHeading: string; eventsAccent: string; categories: string[] };
      gallery: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; statsLabels: string[]; types: string[]; prev: string; next: string };
      contact: {
        heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string;
        formTitle: string; formSubtitle: string; reachUs: string; addr: string; mail: string; tel: string; hours: string; hoursV: string;
        thanks: string; thanksDesc: string;
      };
      hierarchy: {
        heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string;
        central: { title: string; items: string[] };
        provincial: { title: string; items: string[] };
        division: { title: string; items: string[] };
        district: { title: string; items: string[] };
        sector: { title: string; items: string[] };
        unit: { title: string; items: string[] };
        bureauTag: string; bureauHeading: string; bureauAccent: string; bureauSubtitle: string;
      };
      books: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; featured: string; readMore: string; buyNow: string };
      columns: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; readArticle: string; minRead: string; by: string };
      unitedTimes: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; bannerTitle: string; bannerDesc: string; bannerStat1: string; bannerStat2: string; bannerStat3: string; issueLabel: string; topicsLabel: string; pagesLabel: string; readOnline: string; downloadPdf: string; latest: string };
      social: { heroTag: string; heroTitle: string; heroAccent: string; heroSubtitle: string; openAria: string; platforms: Record<string, string> };
    };
    seo: { defaults: { siteName: string }; routes: Record<string, { title: string; description: string }> };
  };
  IDEOLOGIES: Array<{ slug: string; title: BiText; short: BiText; long: BiText; pillars: BiText[]; color: string }>;
  MANIFESTO: Array<{ slug: string; title: BiText; color: string; quote: BiText; overview: BiText; policies: Array<{ title: BiText; detail: BiText }>; target: BiText }>;
  HISTORY: Array<{ year: string; period: BiText; title: BiText; detail: BiText; figure: { name: string; role: BiText; detail: BiText } }>;
  ROADMAP: Array<{ phase: BiText; title: BiText; period: string; status: string; color: string; summary: BiText; goals: BiText[]; kpis: Array<{ label: BiText; current: string; target: string }> }>;
  NEWS: Array<{ platform: string; handle: string; name: BiText; time: string; category: BiText; content: BiText; likes?: string; retweets?: string; replies?: string; shares?: string; comments?: string }>;
  EVENTS: Array<{ title: BiText; date: string; location: string; attendance: string; type: BiText; description: BiText; image?: string }>;
  BOOKS: Array<{ title: BiText; author: BiText; year: string | number; category: BiText; description: BiText; color: string; image?: string }>;
  COLUMNS: Array<{ title: BiText; author: BiText; date: BiText | string; read: BiText | string | number; category: BiText; excerpt: BiText; body: BiText; image?: string }>;
  UNITED_TIMES_ISSUES: Array<{ number: number; title: BiText; date: BiText; topics: number; pages: number; image?: string; color: string; summary: BiText }>;
  WORKING_BUREAU_MEMBERS: Array<{ name: BiText; title: BiText; image?: string }>;
  SOCIAL_LINKS: Array<{ id: string; href: string }>;
  CONTACT_DETAILS: { email: string; phoneDisplay: string; address: BiText; locationShort: BiText };
}

// Red / black / white institutional palette (cycle order keeps covers distinct)
const INSTITUTIONAL_ACCENTS = ["#0B0B0B", "#C53030", "#1F1F1F", "#7F1D1D", "#262626", "#991B1B"];

const HOMEPAGE_MANIFESTO_EXCERPTS: Record<string, string> = {
  education: "Pakistan's education system is one of the most unequal in the world.",
  healthcare:
    "Pakistan's public health system is in collapse. Out-of-pocket healthcare spending is catastrophically high.",
  "judicial-reform":
    "The average civil case in Pakistan's courts takes 10–15 years to resolve. The poor cannot afford lawyers.",
  "economic-reform":
    "Pakistan's economy has been structurally designed to benefit the top 1%. The agricultural feudal class...",
  "social-welfare":
    "Pakistan's social protection system covers less than 10% of those who need it. Women, the elderly, disabled...",
};

export async function runSeed() {
  const dataPath = path.join(process.cwd(), "src", "db", "original-content.json");
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf8")) as OriginalData;
  const d = raw.EN_DICT;

  console.log("Seeding United Pakistan database...");

  // 1. Admin Users (RBAC)
  const defaultAdmins = [
    { name: "Dr. Sana Tariq (Super Admin)", email: "admin@unitedpakistan.pk", pass: "Admin@UP2026!", role: "super_admin" },
    { name: "Karim Bhatti (Editor)", email: "editor@unitedpakistan.pk", pass: "Editor@UP2026!", role: "editor" },
    { name: "Nadia Iqbal (Author)", email: "author@unitedpakistan.pk", pass: "Author@UP2026!", role: "author" },
    { name: "Audit Observer (Viewer)", email: "viewer@unitedpakistan.pk", pass: "Viewer@UP2026!", role: "viewer" },
  ];
  for (const a of defaultAdmins) {
    const existing = await db.select().from(adminUsers).where(eq(adminUsers.email, a.email)).limit(1);
    if (existing.length === 0) {
      const passwordHash = await bcrypt.hash(a.pass, 12);
      await db.insert(adminUsers).values({
        name: a.name,
        email: a.email,
        passwordHash,
        role: a.role,
        isActive: true,
      });
    }
  }

  // 2. Site Settings
  const settingsEntries: Array<{ key: string; value: Record<string, unknown> }> = [
    {
      key: "brand",
      value: {
        siteName: "United Pakistan",
        tagline: "A movement for justice, equality, and systemic reform.",
        description:
          "A movement for justice, equality, and systemic reform. The voice of the voiceless — united for a new Pakistan.",
      },
    },
    {
      key: "contact",
      value: {
        email: raw.CONTACT_DETAILS.email || "info@unitedpakistan.pk",
        phone: raw.CONTACT_DETAILS.phoneDisplay || "+92-51-1234-5678",
        address: en(raw.CONTACT_DETAILS.address) || "Blue Area, Islamabad, Pakistan",
        locationShort: en(raw.CONTACT_DETAILS.locationShort) || "Islamabad, Pakistan",
        officeHours: d.pages.contact.hoursV || "Mon – Fri · 9 AM to 6 PM PKT",
      },
    },
    {
      key: "footer",
      value: {
        brand: "United Pakistan",
        description:
          "A movement for justice, equality, and systemic reform. The voice of the voiceless — united for a new Pakistan.",
        copyright: "© 2026 United Pakistan. All Rights Reserved.",
        tagline: "A movement for justice, equality, and systemic reform.",
      },
    },
    {
      key: "seo_defaults",
      value: {
        siteName: d.seo.defaults.siteName || "United Pakistan",
        defaultTitle: d.seo.routes.home.title,
        defaultDescription: d.seo.routes.home.description,
        ogImage: "/images/hero-rally.jpg",
      },
    },
    { key: "theme", value: { ...DEFAULT_THEME } },
    {
      key: "united_times_banner",
      value: {
        title: d.pages.unitedTimes.bannerTitle,
        description: d.pages.unitedTimes.bannerDesc,
        stat1: d.pages.unitedTimes.bannerStat1,
        stat2: d.pages.unitedTimes.bannerStat2,
        stat3: d.pages.unitedTimes.bannerStat3,
      },
    },
  ];
  for (const s of settingsEntries) {
    await db
      .insert(siteSettings)
      .values(s)
      .onDuplicateKeyUpdate({ set: { key: sql`key` } });
  }

  // 3. Menu Items (exact original header & footer structure)
  const [{ value: menuCount }] = await db.select({ value: count() }).from(menuItems);
  if (Number(menuCount) === 0) {
    const groups = [
      {
        groupKey: "about",
        groupLabel: "About",
        groupOrder: 1,
        items: [
          { label: "About", href: "/about" },
          { label: "History", href: "/history" },
          { label: "Hierarchy", href: "/hierarchy" },
        ],
      },
      {
        groupKey: "vision",
        groupLabel: "Vision",
        groupOrder: 2,
        items: [
          { label: "Ideologies", href: "/ideologies/socialism" },
          { label: "Manifesto", href: "/manifesto/education" },
          { label: "Roadmap", href: "/roadmap" },
        ],
      },
      {
        groupKey: "publications",
        groupLabel: "Publications",
        groupOrder: 3,
        items: [
          { label: "Books", href: "/books" },
          { label: "Columns", href: "/columns" },
          { label: "United Times", href: "/united-times" },
        ],
      },
      {
        groupKey: "media",
        groupLabel: "Media",
        groupOrder: 4,
        items: [
          { label: "News", href: "/news" },
          { label: "Gallery", href: "/gallery" },
          { label: "Social", href: "/social" },
          { label: "Contact", href: "/contact" },
        ],
      },
    ];
    for (const loc of ["header", "footer"] as const) {
      for (const g of groups) {
        for (let i = 0; i < g.items.length; i++) {
          await db.insert(menuItems).values({
            location: loc,
            groupKey: g.groupKey,
            groupLabel: loc === "footer" ? g.groupLabel.toUpperCase() : g.groupLabel,
            label: g.items[i].label,
            href: g.items[i].href,
            groupOrder: g.groupOrder,
            sortOrder: i + 1,
            isVisible: true,
          });
        }
      }
    }
  }

  // 3b. Header menu: the five groups requested by the client.
  // Footer navigation is deliberately left untouched.
  const headerRows = await db.select().from(menuItems).where(eq(menuItems.location, "header"));
  const headerIsCurrent =
    headerRows.some((r) => r.groupKey === "home") &&
    headerRows.some((r) => r.label === "Central President" && r.href === "/central-president") &&
    headerRows.some((r) => r.label === "Hierarchy" && r.href === "/hierarchy") &&
    headerRows.some((r) => r.label === "Contact Us");
  if (!headerIsCurrent) {
    const menu: Array<{
      groupKey: string;
      groupLabel: string;
      groupOrder: number;
      items: Array<{ label: string; href: string; description?: string }>;
    }> = [
      {
        groupKey: "home",
        groupLabel: "Home",
        groupOrder: 1,
        items: [{ label: "Home", href: "/", description: "summary of all" }],
      },
      {
        groupKey: "about",
        groupLabel: "About",
        groupOrder: 2,
        items: [
          { label: "About", href: "/about" },
          { label: "History", href: "/history" },
          { label: "Central President", href: "/central-president" },
          { label: "Hierarchy", href: "/hierarchy" },
        ],
      },
      {
        groupKey: "vision",
        groupLabel: "Vision",
        groupOrder: 3,
        items: [
          { label: "Ideologies", href: "/ideologies/socialism", description: "brief intro of our 5 ideologies" },
          { label: "Manifesto", href: "/manifesto/education", description: "salient features" },
          { label: "Roadmap", href: "/roadmap", description: "our strategy past present future" },
        ],
      },
      {
        groupKey: "publications",
        groupLabel: "Publications",
        groupOrder: 4,
        items: [
          { label: "Books", href: "/books" },
          { label: "Columns", href: "/columns" },
          { label: "United Times", href: "/united-times" },
        ],
      },
      {
        groupKey: "media",
        groupLabel: "Media",
        groupOrder: 5,
        items: [
          { label: "News", href: "/news", description: "party news" },
          { label: "Gallery", href: "/gallery" },
          { label: "Contact Us", href: "/contact" },
        ],
      },
    ];
    await db.delete(menuItems).where(eq(menuItems.location, "header"));
    await db.insert(menuItems).values(
      menu.flatMap((group) =>
        group.items.map((item, index) => ({
          location: "header" as const,
          groupKey: group.groupKey,
          groupLabel: group.groupLabel,
          label: item.label,
          href: item.href,
          description: item.description || "",
          groupOrder: group.groupOrder,
          sortOrder: index + 1,
          isVisible: true,
        }))
      )
    );
  }

  // 4. Homepage Sections (exact original prompt & staging copy)
  const hs = [
    {
      sectionKey: "hero",
      eyebrow: "The Time Is Now",
      heading: "Power to the",
      accent: "People.",
      description:
        "A movement for justice, equality, and unyielding reform. Pakistan belongs to its people. It is time to take it back.",
      buttonLabel: "Join Now",
      buttonHref: "#join",
      secondaryButtonLabel: "",
      imageUrl: "/images/hero-rally.jpg",
      sortOrder: 1,
    },
    {
      sectionKey: "about",
      eyebrow: "About the Movement",
      heading: "We Are the",
      accent: "Storm.",
      description:
        "For decades, the system has worked only for the privileged few. United Pakistan is not just another political party — we are a revolution born from streets, universities, factories, and farms.",
      buttonLabel: "Learn More",
      buttonHref: "/about",
      secondaryButtonLabel: "",
      imageUrl: "/images/about-movement.jpg",
      sortOrder: 2,
    },
    {
      sectionKey: "ideologies",
      eyebrow: "Ideological Foundation",
      heading: "Five",
      accent: "Pillars",
      description: "",
      buttonLabel: "Explore All",
      buttonHref: "/ideologies/socialism",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 3,
    },
    {
      sectionKey: "history",
      eyebrow: "Our Story",
      heading: "Party",
      accent: "History",
      description:
        "From Pakistan's founding in 1947 to the birth of United Pakistan in 2015 — a movement rooted in decades of resistance, sacrifice, and the relentless pursuit of justice.",
      buttonLabel: "Full Timeline",
      buttonHref: "/history",
      secondaryButtonLabel: "",
      imageUrl: "/images/history-heritage.jpg",
      sortOrder: 4,
    },
    {
      sectionKey: "roadmap",
      eyebrow: "Strategic Vision",
      heading: "Our",
      accent: "Roadmap",
      description: "",
      buttonLabel: "Full Strategy",
      buttonHref: "/roadmap",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 5,
    },
    {
      sectionKey: "manifesto",
      eyebrow: "Our Platform",
      heading: "The",
      accent: "Manifesto",
      description: "",
      buttonLabel: "Read Full Manifesto",
      buttonHref: "/manifesto/education",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 6,
    },
    {
      sectionKey: "news",
      eyebrow: "Stay Updated",
      heading: "Latest",
      accent: "News",
      description: "",
      buttonLabel: "All Updates",
      buttonHref: "/news",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 7,
    },
    {
      sectionKey: "gallery",
      eyebrow: "On the Ground",
      heading: "Events",
      accent: "Gallery",
      description: "",
      buttonLabel: "Full Gallery",
      buttonHref: "/gallery",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 8,
    },
    {
      sectionKey: "books",
      eyebrow: "Read the Movement",
      heading: "Featured",
      accent: "Books",
      description: "",
      buttonLabel: "All Books",
      buttonHref: "/books",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 9,
    },
    {
      sectionKey: "columns",
      eyebrow: "Voices of the Movement",
      heading: "Latest",
      accent: "Columns",
      description: "",
      buttonLabel: "All Columns",
      buttonHref: "/columns",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 10,
    },
    {
      sectionKey: "united_times",
      eyebrow: "Quarterly Journal",
      heading: "United",
      accent: "Times",
      description:
        "Read the official journal of the movement — long-form essays, dispatches and analysis published every three to four months.",
      buttonLabel: "All Issues",
      buttonHref: "/united-times",
      secondaryButtonLabel: "",
      imageUrl: "/images/journal-cover.jpg",
      sortOrder: 11,
    },
    {
      sectionKey: "leadership",
      eyebrow: "Party Leadership",
      heading: "Working",
      accent: "Bureau",
      description: "",
      buttonLabel: "Full Hierarchy",
      buttonHref: "/hierarchy",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 12,
    },
    {
      sectionKey: "cta",
      eyebrow: "Join Us",
      heading: "Stand With the",
      accent: "Movement",
      description:
        "The revolution requires your voice. Whether you march, donate, or organise — every Pakistani has a role to play.",
      buttonLabel: "Join Now",
      buttonHref: "#join",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 13,
    },
    {
      sectionKey: "videos",
      eyebrow: "Watch & Listen",
      heading: "Podcast",
      accent: "Videos",
      description:
        "Conversations with the movement's leaders — watch them here or on our YouTube channel.",
      buttonLabel: "Visit YouTube Channel",
      buttonHref: "https://www.youtube.com/@unitedpakistanofficial",
      secondaryButtonLabel: "",
      imageUrl: "",
      sortOrder: 14,
    },
  ];
  for (const row of hs) {
    await db
      .insert(homepageSections)
      .values({ ...row, status: "published" })
      .onDuplicateKeyUpdate({ set: { sectionKey: sql`sectionKey` } });
  }

  // 5. Statistics
  const [{ value: statCount }] = await db.select({ value: count() }).from(statistics);
  if (Number(statCount) === 0) {
    await db.insert(statistics).values([
      { scope: "home", value: "2M+", label: "Members", description: "", sortOrder: 1, status: "published" },
      { scope: "home", value: "450+", label: "Chapters", description: "", sortOrder: 2, status: "published" },
      { scope: "home", value: "1,200+", label: "Rallies", description: "", sortOrder: 3, status: "published" },
      { scope: "home", value: "120+", label: "Cities", description: "", sortOrder: 4, status: "published" },
      { scope: "about", value: "2015", label: d.pages.about.founded, description: d.pages.about.foundedDesc, sortOrder: 1, status: "published" },
      { scope: "about", value: "2M+", label: d.pages.about.members, description: d.pages.about.membersDesc, sortOrder: 2, status: "published" },
      { scope: "about", value: "450+", label: d.pages.about.chaptersLabel, description: d.pages.about.chaptersDesc, sortOrder: 3, status: "published" },
      { scope: "gallery", value: "1,200+", label: d.pages.gallery.statsLabels[0] || "Events Held", description: "", sortOrder: 1, status: "published" },
      { scope: "gallery", value: "5M+", label: d.pages.gallery.statsLabels[1] || "Participants", description: "", sortOrder: 2, status: "published" },
      { scope: "gallery", value: "120+", label: d.pages.gallery.statsLabels[2] || "Cities", description: "", sortOrder: 3, status: "published" },
      { scope: "gallery", value: "2024", label: d.pages.gallery.statsLabels[3] || "Peak Year", description: "", sortOrder: 4, status: "published" },
    ]);
  }

  // 6. All 13 Original Inner Pages
  const p = d.pages;
  const seo = d.seo.routes;
  const pageEntries = [
    {
      slug: "about",
      title: "About",
      heroTag: p.about.heroTag,
      heroTitle: p.about.heroTitle,
      heroAccent: p.about.heroAccent,
      heroSubtitle: p.about.heroSubtitle,
      seoTitle: seo.about.title,
      seoDescription: seo.about.description,
      content: {
        whyTag: p.about.whyTag,
        whyHeading: p.about.whyHeading,
        whyAccent: p.about.whyAccent,
        whyP1: p.about.whyP1,
        whyP2: p.about.whyP2,
        whyP3: p.about.whyP3,
        valuesTag: p.about.valuesTag,
        valuesHeading: p.about.valuesHeading,
        valuesAccent: p.about.valuesAccent,
        values: p.about.values,
        quote: p.about.quote,
        quoteSource: p.about.quoteSource,
        ctaHeading: p.about.ctaHeading,
        ctaAccent: p.about.ctaAccent,
        ctaBody: p.about.ctaBody,
        ctaJoin: p.about.ctaJoin,
        ctaIdeologies: p.about.ctaIdeologies,
      },
    },
    {
      slug: "history",
      title: "History",
      heroTag: p.history.heroTag,
      heroTitle: p.history.heroTitle,
      heroAccent: p.history.heroAccent,
      heroSubtitle: p.history.heroSubtitle,
      seoTitle: seo.history.title,
      seoDescription: seo.history.description,
      content: {},
    },
    {
      slug: "hierarchy",
      title: "Hierarchy",
      heroTag: p.hierarchy.heroTag,
      heroTitle: p.hierarchy.heroTitle,
      heroAccent: p.hierarchy.heroAccent,
      heroSubtitle: p.hierarchy.heroSubtitle,
      seoTitle: seo.hierarchy.title,
      seoDescription: seo.hierarchy.description,
      content: {
        tiers: [
          { level: 1, title: p.hierarchy.central.title, items: p.hierarchy.central.items },
          { level: 2, title: p.hierarchy.provincial.title, items: p.hierarchy.provincial.items },
          { level: 3, title: p.hierarchy.division.title, items: p.hierarchy.division.items },
          { level: 4, title: p.hierarchy.district.title, items: p.hierarchy.district.items },
          { level: 5, title: p.hierarchy.sector.title, items: p.hierarchy.sector.items },
          { level: 6, title: p.hierarchy.unit.title, items: p.hierarchy.unit.items },
        ],
        bureauTag: p.hierarchy.bureauTag,
        bureauHeading: p.hierarchy.bureauHeading,
        bureauAccent: p.hierarchy.bureauAccent,
        bureauSubtitle: p.hierarchy.bureauSubtitle,
      },
    },
    {
      slug: "ideologies",
      title: "Ideologies",
      heroTag: p.ideologies.heroTag,
      heroTitle: p.ideologies.heroTitle,
      heroAccent: p.ideologies.heroAccent,
      heroSubtitle: p.ideologies.heroSubtitle,
      seoTitle: seo.ideologies.title,
      seoDescription: seo.ideologies.description,
      content: { corePrinciples: p.ideologies.corePrinciples, previous: p.ideologies.previous, next: p.ideologies.next },
    },
    {
      slug: "manifesto",
      title: "Manifesto",
      heroTag: p.manifesto.heroTag,
      heroTitle: p.manifesto.heroTitle,
      heroAccent: p.manifesto.heroAccent,
      heroSubtitle: p.manifesto.heroSubtitle,
      seoTitle: seo.manifesto.title,
      seoDescription: seo.manifesto.description,
      content: { targetLabel: p.manifesto.target },
    },
    {
      slug: "roadmap",
      title: "Roadmap",
      heroTag: p.roadmap.heroTag,
      heroTitle: p.roadmap.heroTitle,
      heroAccent: p.roadmap.heroAccent,
      heroSubtitle: p.roadmap.heroSubtitle,
      seoTitle: seo.roadmap.title,
      seoDescription: seo.roadmap.description,
      content: {
        activeNow: p.roadmap.activeNow,
        keyGoals: p.roadmap.keyGoals,
        progress: p.roadmap.progress,
        target: p.roadmap.target,
        timeline: p.roadmap.timeline,
      },
    },
    {
      slug: "books",
      title: "Books",
      heroTag: p.books.heroTag,
      heroTitle: p.books.heroTitle,
      heroAccent: p.books.heroAccent,
      heroSubtitle: p.books.heroSubtitle,
      seoTitle: seo.books.title,
      seoDescription: seo.books.description,
      content: { featured: p.books.featured, readMore: p.books.readMore, buyNow: p.books.buyNow },
    },
    {
      slug: "columns",
      title: "Columns",
      heroTag: p.columns.heroTag,
      heroTitle: p.columns.heroTitle,
      heroAccent: p.columns.heroAccent,
      heroSubtitle: p.columns.heroSubtitle,
      seoTitle: seo.columns.title,
      seoDescription: seo.columns.description,
      content: { readArticle: p.columns.readArticle, minRead: p.columns.minRead, by: p.columns.by },
    },
    {
      slug: "united-times",
      title: "United Times",
      heroTag: p.unitedTimes.heroTag,
      heroTitle: p.unitedTimes.heroTitle,
      heroAccent: p.unitedTimes.heroAccent,
      heroSubtitle: p.unitedTimes.heroSubtitle,
      seoTitle: seo.unitedTimes.title,
      seoDescription: seo.unitedTimes.description,
      content: {
        bannerTitle: p.unitedTimes.bannerTitle,
        bannerDesc: p.unitedTimes.bannerDesc,
        bannerStat1: p.unitedTimes.bannerStat1,
        bannerStat2: p.unitedTimes.bannerStat2,
        bannerStat3: p.unitedTimes.bannerStat3,
        readOnline: p.unitedTimes.readOnline,
        downloadPdf: p.unitedTimes.downloadPdf,
        latest: p.unitedTimes.latest,
      },
    },
    {
      slug: "news",
      title: "News",
      heroTag: p.news.heroTag,
      heroTitle: p.news.heroTitle,
      heroAccent: p.news.heroAccent,
      heroSubtitle: p.news.heroSubtitle,
      seoTitle: seo.news.title,
      seoDescription: seo.news.description,
      content: {
        socialTag: p.news.socialTag,
        socialHeading: p.news.socialHeading,
        socialAccent: p.news.socialAccent,
        eventsTag: p.news.eventsTag,
        eventsHeading: p.news.eventsHeading,
        eventsAccent: p.news.eventsAccent,
        categories: p.news.categories,
      },
    },
    {
      slug: "gallery",
      title: "Gallery",
      heroTag: p.gallery.heroTag,
      heroTitle: p.gallery.heroTitle,
      heroAccent: p.gallery.heroAccent,
      heroSubtitle: p.gallery.heroSubtitle,
      seoTitle: seo.gallery.title,
      seoDescription: seo.gallery.description,
      content: { types: p.gallery.types },
    },
    {
      slug: "social",
      title: "Social",
      heroTag: p.social.heroTag,
      heroTitle: p.social.heroTitle,
      heroAccent: p.social.heroAccent,
      heroSubtitle: p.social.heroSubtitle,
      seoTitle: seo.social.title,
      seoDescription: seo.social.description,
      content: { openAria: p.social.openAria },
    },
    {
      slug: "contact",
      title: "Contact",
      heroTag: p.contact.heroTag,
      heroTitle: p.contact.heroTitle,
      heroAccent: p.contact.heroAccent,
      heroSubtitle: p.contact.heroSubtitle,
      seoTitle: seo.contact.title,
      seoDescription: seo.contact.description,
      content: {
        formTitle: p.contact.formTitle,
        formSubtitle: p.contact.formSubtitle,
        reachUs: p.contact.reachUs,
        addr: p.contact.addr,
        mail: p.contact.mail,
        tel: p.contact.tel,
        hours: p.contact.hours,
        thanks: p.contact.thanks,
        thanksDesc: p.contact.thanksDesc,
      },
    },
  ];
  for (const pg of pageEntries) {
    await db
      .insert(pages)
      .values({ ...pg, status: "published" })
      .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });
  }

  // 7. Ideologies (5)
  for (let i = 0; i < raw.IDEOLOGIES.length; i++) {
    const item = raw.IDEOLOGIES[i];
    await db
      .insert(ideologies)
      .values({
        slug: item.slug,
        title: en(item.title),
        shortDescription: en(item.short),
        longDescription: en(item.long),
        pillars: item.pillars.map((pl) => en(pl)),
        color: item.color,
        sortOrder: i + 1,
        status: "published",
      })
      .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });
  }

  // 8. History Milestones (7)
  const [{ value: histCount }] = await db.select({ value: count() }).from(historyMilestones);
  if (Number(histCount) === 0) {
    const homeMap: Record<string, { year: string; title: string }> = {
      "1947": { year: "1947", title: "Foundation of Pakistan" },
      "2015": { year: "2015", title: "United Pakistan Founded" },
      "2020–2024": { year: "2024", title: "The Movement Rises" },
    };
    for (let i = 0; i < raw.HISTORY.length; i++) {
      const h = raw.HISTORY[i];
      const hm = homeMap[h.year];
      await db.insert(historyMilestones).values({
        year: h.year,
        period: en(h.period),
        title: en(h.title),
        detail: en(h.detail),
        figureName: h.figure?.name || "",
        figureRole: en(h.figure?.role),
        figureDetail: en(h.figure?.detail),
        isFeaturedHome: Boolean(hm),
        homeYear: hm?.year || h.year,
        homeTitle: hm?.title || en(h.title),
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 9. Roadmap Phases (4)
  const [{ value: roadCount }] = await db.select({ value: count() }).from(roadmapPhases);
  if (Number(roadCount) === 0) {
    for (let i = 0; i < raw.ROADMAP.length; i++) {
      const r = raw.ROADMAP[i];
      await db.insert(roadmapPhases).values({
        phaseLabel: en(r.phase),
        phaseNumber: i + 1,
        title: en(r.title),
        period: r.period,
        summary: en(r.summary),
        phaseStatus: r.status || "upcoming",
        goals: r.goals.map((g) => en(g)),
        kpis: (r.kpis || []).map((k) => ({ label: en(k.label), current: k.current, target: k.target })),
        color: INSTITUTIONAL_ACCENTS[i % INSTITUTIONAL_ACCENTS.length],
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 10. Manifesto Topics (5)
  for (let i = 0; i < raw.MANIFESTO.length; i++) {
    const m = raw.MANIFESTO[i];
    await db
      .insert(manifestoTopics)
      .values({
        slug: m.slug,
        title: en(m.title),
        homepageExcerpt: HOMEPAGE_MANIFESTO_EXCERPTS[m.slug] || en(m.overview).slice(0, 140),
        quote: en(m.quote),
        overview: en(m.overview),
        policies: m.policies.map((pol) => ({ title: en(pol.title), detail: en(pol.detail) })),
        target: en(m.target),
        color: INSTITUTIONAL_ACCENTS[i % INSTITUTIONAL_ACCENTS.length],
        sortOrder: i + 1,
        status: "published",
      })
      .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });
  }

  // 11. News Items (6 — first 4 featured on homepage)
  const [{ value: newsCount }] = await db.select({ value: count() }).from(newsItems);
  if (Number(newsCount) === 0) {
    for (let i = 0; i < raw.NEWS.length; i++) {
      const n = raw.NEWS[i];
      await db.insert(newsItems).values({
        platform: n.platform,
        authorName: en(n.name),
        handle: n.handle,
        relativeTime: n.time,
        category: en(n.category),
        content: en(n.content),
        likes: n.likes || "0",
        shares: n.retweets || n.shares || "0",
        comments: n.replies || n.comments || "0",
        imageUrl: "",
        isFeaturedHome: i < 4,
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 12. Events (6 — first 4 featured on homepage)
  const [{ value: evCount }] = await db.select({ value: count() }).from(events);
  if (Number(evCount) === 0) {
    for (let i = 0; i < raw.EVENTS.length; i++) {
      const ev = raw.EVENTS[i];
      await db.insert(events).values({
        type: en(ev.type),
        title: en(ev.title),
        eventDate: ev.date,
        location: ev.location,
        attendance: ev.attendance,
        description: en(ev.description),
        imageUrl: ev.image || "/images/event-lahore.jpg",
        isFeaturedHome: i < 4,
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 13. Books (6 — first 4 featured on homepage)
  const [{ value: bookCount }] = await db.select({ value: count() }).from(books);
  if (Number(bookCount) === 0) {
    for (let i = 0; i < raw.BOOKS.length; i++) {
      const b = raw.BOOKS[i];
      await db.insert(books).values({
        title: en(b.title),
        author: en(b.author),
        year: String(b.year),
        category: en(b.category),
        description: en(b.description),
        excerpt: en(b.description),
        color: INSTITUTIONAL_ACCENTS[i % INSTITUTIONAL_ACCENTS.length],
        coverUrl: b.image || "/images/archive/up-158999805917-md.jpg",
        isFeatured: i < 4,
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 14. Columns (5 — first 3 featured on homepage)
  for (let i = 0; i < raw.COLUMNS.length; i++) {
    const c = raw.COLUMNS[i];
    const titleStr = en(c.title);
    const readRaw = en(c.read as BiText | string);
    const readingTime = readRaw.includes("min") ? readRaw : `${String(c.read)} min read`;
    await db
      .insert(columns)
      .values({
        slug: slugify(titleStr),
        title: titleStr,
        author: en(c.author),
        publishedDate: en(c.date as BiText | string),
        readingTime,
        category: en(c.category),
        excerpt: en(c.excerpt),
        body: en(c.body),
        imageUrl: c.image || "/images/archive/up-1554224155-6-lg.jpg",
        isFeaturedHome: i < 3,
        sortOrder: i + 1,
        status: "published",
      })
      .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });
  }

  // 15. United Times Journal Issues (6 — top 3 featured on homepage)
  for (let i = 0; i < raw.UNITED_TIMES_ISSUES.length; i++) {
    const u = raw.UNITED_TIMES_ISSUES[i];
    await db
      .insert(journalIssues)
      .values({
        issueNumber: u.number,
        title: en(u.title),
        publishDate: en(u.date),
        topicsCount: u.topics,
        pagesCount: u.pages,
        summary: en(u.summary),
        coverUrl: u.image || "/images/journal-cover.jpg",
        pdfUrl: "",
        color: INSTITUTIONAL_ACCENTS[i % INSTITUTIONAL_ACCENTS.length],
        isFeaturedHome: i < 3,
        sortOrder: i + 1,
        status: "published",
      })
      .onDuplicateKeyUpdate({ set: { issueNumber: sql`issueNumber` } });
  }

  // 16. Leadership Profiles (8 Working Bureau — first 4 featured on homepage)
  const [{ value: leadCount }] = await db.select({ value: count() }).from(leadershipProfiles);
  if (Number(leadCount) === 0) {
    for (let i = 0; i < raw.WORKING_BUREAU_MEMBERS.length; i++) {
      const m = raw.WORKING_BUREAU_MEMBERS[i];
      await db.insert(leadershipProfiles).values({
        name: en(m.name),
        role: en(m.title),
        bio: "",
        tier: "working_bureau",
        photoUrl: m.image || "",
        isFeaturedHome: i < 4,
        sortOrder: i + 1,
        status: "published",
      });
    }
  }

  // 17. Social Links (5)
  const socialMeta: Record<string, { label: string; handle: string }> = {
    facebook: { label: "Facebook", handle: "United Pakistan Movement" },
    x: { label: "X", handle: "@UnitedPakistanPK" },
    instagram: { label: "Instagram", handle: "@unitedpakistan" },
    youtube: { label: "YouTube", handle: "@unitedpakistan" },
    tiktok: { label: "TikTok", handle: "@unitedpakistan" },
  };
  for (let i = 0; i < raw.SOCIAL_LINKS.length; i++) {
    const s = raw.SOCIAL_LINKS[i];
    const meta = socialMeta[s.id] || { label: s.id, handle: "@unitedpakistan" };
    await db
      .insert(socialLinks)
      .values({
        platform: s.id,
        label: meta.label,
        handle: meta.handle,
        url: s.href,
        sortOrder: i + 1,
        isVisible: true,
      })
      .onDuplicateKeyUpdate({ set: { platform: sql`platform` } });
  }

  // 18. Media Assets catalog (register existing generated & archive images)
  const [{ value: mediaCount }] = await db.select({ value: count() }).from(mediaAssets);
  if (Number(mediaCount) === 0) {
    const dirs = [
      { dir: path.join(process.cwd(), "public", "images"), prefix: "/images", folder: "editorial" },
      { dir: path.join(process.cwd(), "public", "images", "archive"), prefix: "/images/archive", folder: "archive" },
    ];
    for (const entry of dirs) {
      if (!fs.existsSync(entry.dir)) continue;
      for (const file of fs.readdirSync(entry.dir)) {
        if (!/\.(jpg|jpeg|png|webp)$/i.test(file)) continue;
        const full = path.join(entry.dir, file);
        const stat = fs.statSync(full);
        await db.insert(mediaAssets).values({
          filename: file,
          originalName: file,
          url: `${entry.prefix}/${file}`,
          mimeType: file.endsWith(".png") ? "image/png" : "image/jpeg",
          sizeBytes: stat.size,
          altText: file.replace(/\.(jpg|jpeg|png|webp)$/i, "").replace(/[-_]/g, " "),
          folder: entry.folder,
        });
      }
    }
  }

  // 19. Podcast videos: verified uploads from the United Pakistan Official channel.
  // The first entry (the link supplied by the client) is the main player by default.
  const VERIFIED_CHANNEL_VIDEOS: Array<{ title: string; id: string }> = [
      { title: "Complete Podcast | Philosophical,Ideological & Intellectual-Historical Continuity of United Pakistan", id: "NuI5DPXhKRA" },
      { title: "The Philosophical, Ideological, Intellectual, and Historical Continuity of United Pakistan", id: "TazVz4AyKsw" },
      { title: "Message of Revolution |Markazi Tarbiati Seminar| Central President United Pakistan Sardar Abdul Rouf", id: "bC0c8xSV7r8" },
      { title: "Essentials of a Revolutionary Movement | Mian Adeel Ahmad | United Pakistan", id: "Vb1LLuLPTFc" },
      { title: "Paigham-e-Inqilab | Revolutionary Message | Sardar Abdul Rouf Central President United Pakistan", id: "LgE9OhyWrbs" },
      { title: "Freedom Beyond Independence: Its True Meaning and Demands | Mian Adeel Ahmad | United Pakistan", id: "94YrtfqUTtA" },
      { title: "Growing Chaos in Pakistan and the Need for Revolution | Amir Ali Shah | United Pakistan", id: "kLMeU037HJo" },
      { title: "What is Socialism | Sardar Abdul Rouf | Central President United Pakistan", id: "WE8050tzJtM" },
      { title: "Why Are Europe and America Clashing? | Real Reason Behind Western Conflicts | Sardar Abdul Rouf", id: "2Zz24ZlAc2A" },
      { title: "May Day - Jab Takht Giraye Jayen Ge Jab Taaj Uchaaly Jayen Ge | Sardar Abdul Rouf | United Pakistan", id: "5nqz2KLlIeo" },
      { title: "Who really runs the world? USA? Israel? Or something bigger? | Sardar Abdul Rouf | United Pakistan", id: "ehaMARK-PAY" },
      { title: "What is Socialism? | سوشلزم کیا ہے | Why Revolution the only Answer | Sardar Abdul Rouf", id: "_UcEbKvcm5E" },
      { title: "What is Socialism ? Exposing propaganda Against Socialism in pakistan", id: "DCAElkUh7YE" },
      { title: "World order will change after US Iran War | Massacre of Minab School in Iran | United Pakistan", id: "bCW95a-c1d4" },
      { title: "Changing World, Changing Pakistan | Iran Resistance | Central President United Pakistan", id: "WR00ZwkUaQ4" },
      { title: "Introduction to United Pakistan | Baseer Ahmad | Seminar + Iftar Program | Hazro City", id: "KmrWS-HlM5Q" },
      { title: "The Revolutionary Thought and Praxis of Molana Ubaidullah Sindhi and United Pakistan | Raja Israr", id: "HTxa43BAhGg" },
      { title: "The war against terrorists and the indispensable requirements of counter-terrorism", id: "jfnaL-ZUo3M" },
      { title: "Eid Mubarak #eidmubarak #iran #eidwithiran", id: "-wf2HoMe4PE" },
      { title: "Reasons & Reality of US Aggression on Iran | Multipolar World vs US Hegemony | Sardar Abdul Rouf", id: "UIM6CMhzXW4" },
      { title: "US Imperial Aggression on Iran and the Future of Humanity | Sardar Abdul Rouf | United Pakistan", id: "Cxn3Vitcts4" },
      { title: "United Pakistan: Axis of Youth Hopes | The Capitalist System Is Exposed | Baseer Ahmad", id: "WeUUZR9LTfE" },
      { title: "The Invincible Resistance of the Martyred Ayatollah Khamenei l Sardar Abdul Rouf", id: "zPK40g3tq68" },
      { title: "Pakistan’s Federation is in Crisis — and the Youth Hold the Key to Change | Mian Adeel Ahmad", id: "Nr3AKuNbt7Y" },
      { title: "Is haal m hum deewano sa tum khty ho khamosh rho, Poem by Saim Inqalabi #unitedpakistan", id: "KAjFTnmIifk" },
      { title: "United Pakistan: The Core of Pakistani Youth’s Aspirations | Baseer Ahmed | United Pakistan", id: "wxSe7rXEMR0" },
      { title: "Pakistan at crossroads — A Need for New Social Contract | Amir Ali Shah | United Pakistan", id: "Ik6KRRp1cNQ" },
      { title: "Sultani e Jamhoor Ka Aata Hai Zamana | People’s Power Is Rising| Sardar Abdul Rouf | United Pakistan", id: "ivQN1FhP-w0" },
      { title: "National anthem at 15th Convention  United Pakistan 2026", id: "0DS76Jh9pyc" },
      { title: "Why United Pakistan Is the Central Hope of Pakistan’s Youth | Amir Ali Shah | Muzaffarabad Seminar", id: "hx7SlYMvY8M" },
  ];
  const [{ value: videoCount }] = await db.select({ value: count() }).from(videos);
  if (Number(videoCount) === 0) {
    await db.insert(videos).values(
      VERIFIED_CHANNEL_VIDEOS.map((video, index) => ({
        title: video.title,
        youtubeId: video.id,
        kind: "video",
        playlistId: "",
        category: "Podcast",
        description: "",
        leaderName: "",
        leaderRole: "",
        leaderPhotoUrl: "",
        thumbnailUrl: "",
        duration: "",
        publishedDate: "",
        isFeaturedHome: true,
        sortOrder: index + 1,
        status: "published",
      }))
    );
  } else {
    // Keep the CMS in sync when already seeded: add only genuinely new uploads.
    const existing = new Set((await db.select({ id: videos.youtubeId }).from(videos)).map((v) => v.id));
    for (const [index, video] of VERIFIED_CHANNEL_VIDEOS.entries()) {
      if (!existing.has(video.id)) {
        await db.insert(videos).values({
          title: video.title,
          youtubeId: video.id,
          kind: "video",
          category: "Podcast",
          isFeaturedHome: true,
          sortOrder: index + 1,
          status: "published",
        });
      }
    }
  }

  // 19b. Central President page (separate from Hierarchy) for CMS editing.
  await db
    .insert(pages)
    .values({
      slug: "central-president",
      title: "Central President",
      heroTag: "Party Leadership",
      heroTitle: "Central",
      heroAccent: "President",
      heroSubtitle:
        "Sardar Abdul Rouf is the Central President of United Pakistan. His messages and seminar addresses are published through the movement's official channels.",
      heroImage: "/images/hero-rally.jpg",
      content: {
        office: "Central President, United Pakistan",
        name: "Sardar Abdul Rouf",
        hierarchyLabel: "View Party Structure",
      },
      seoTitle: "Central President — United Pakistan",
      seoDescription:
        "Sardar Abdul Rouf is the Central President of United Pakistan. His messages and seminar addresses are published through the movement's official channels.",
      status: "published",
    })
    .onDuplicateKeyUpdate({ set: { slug: sql`slug` } });

  // 20. Hero background pictures for every inner page (fills blanks only).
  const HERO_IMAGES: Record<string, string> = {
    about: "/images/about-movement.jpg",
    history: "/images/history-heritage.jpg",
    hierarchy: "/images/event-karachi-youth.jpg",
    ideologies: "/images/hero-nation.jpg",
    manifesto: "/images/event-peshawar-workers.jpg",
    roadmap: "/images/event-islamabad-march.jpg",
    books: "/images/journal-cover.jpg",
    columns: "/images/hero-youth.jpg",
    "united-times": "/images/event-karachi-night.jpg",
    news: "/images/event-lahore.jpg",
    gallery: "/images/event-women-summit.jpg",
    social: "/images/hero-farmers.jpg",
    contact: "/images/history-heritage.jpg",
    "central-president": "/images/hero-rally.jpg",
  };
  const pagesWithoutArt = await db
    .select({ slug: pages.slug })
    .from(pages)
    .where(eq(pages.heroImage, ""));
  const artBySlug = new Map(pagesWithoutArt.map((row) => [row.slug, HERO_IMAGES[row.slug]]));
  for (const [slug, image] of artBySlug) {
    if (image) await db.update(pages).set({ heroImage: image }).where(eq(pages.slug, slug));
  }

  // 21. Journal issue authors (fills blanks only, admin edits are preserved).
  await db
    .update(journalIssues)
    .set({ author: "United Pakistan" })
    .where(eq(journalIssues.author, ""));

  console.log("Seed complete.");
}

if (require.main === module) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Seed failed:", err);
      process.exit(1);
    });
}
