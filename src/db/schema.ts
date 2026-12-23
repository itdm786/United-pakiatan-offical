import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("viewer"), // super_admin | editor | author | viewer
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const adminSessions = pgTable("admin_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => adminUsers.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(), // brand | contact | footer | seo_defaults | united_times_banner
  value: jsonb("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const menuItems = pgTable("menu_items", {
  id: serial("id").primaryKey(),
  location: text("location").notNull().default("header"), // header | footer
  groupKey: text("group_key").notNull(), // home | about | vision | publications | media
  groupLabel: text("group_label").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  description: text("description").notNull().default(""),
  groupOrder: integer("group_order").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const homepageSections = pgTable("homepage_sections", {
  id: serial("id").primaryKey(),
  sectionKey: text("section_key").notNull().unique(),
  eyebrow: text("eyebrow").notNull().default(""),
  heading: text("heading").notNull().default(""),
  accent: text("accent").notNull().default(""),
  description: text("description").notNull().default(""),
  buttonLabel: text("button_label").notNull().default(""),
  buttonHref: text("button_href").notNull().default(""),
  secondaryButtonLabel: text("secondary_button_label").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"), // published | draft
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pages = pgTable("pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  heroTag: text("hero_tag").notNull().default(""),
  heroTitle: text("hero_title").notNull().default(""),
  heroAccent: text("hero_accent").notNull().default(""),
  heroSubtitle: text("hero_subtitle").notNull().default(""),
  heroImage: text("hero_image").notNull().default(""),
  content: jsonb("content").$type<Record<string, unknown>>().notNull().default({}),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const statistics = pgTable("statistics", {
  id: serial("id").primaryKey(),
  scope: text("scope").notNull().default("home"), // home | about | gallery
  value: text("value").notNull(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ideologies = pgTable("ideologies", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  shortDescription: text("short_description").notNull(),
  longDescription: text("long_description").notNull(),
  pillars: jsonb("pillars").$type<string[]>().notNull().default([]),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const historyMilestones = pgTable("history_milestones", {
  id: serial("id").primaryKey(),
  year: text("year").notNull(),
  period: text("period").notNull().default(""),
  title: text("title").notNull(),
  detail: text("detail").notNull(),
  figureName: text("figure_name").notNull().default(""),
  figureRole: text("figure_role").notNull().default(""),
  figureDetail: text("figure_detail").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  homeYear: text("home_year").notNull().default(""),
  homeTitle: text("home_title").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const roadmapPhases = pgTable("roadmap_phases", {
  id: serial("id").primaryKey(),
  phaseLabel: text("phase_label").notNull(),
  phaseNumber: integer("phase_number").notNull(),
  title: text("title").notNull(),
  period: text("period").notNull(),
  summary: text("summary").notNull(),
  phaseStatus: text("phase_status").notNull().default("upcoming"), // active | upcoming | completed
  goals: jsonb("goals").$type<string[]>().notNull().default([]),
  kpis: jsonb("kpis")
    .$type<Array<{ label: string; current: string; target: string }>>()
    .notNull()
    .default([]),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const manifestoTopics = pgTable("manifesto_topics", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  homepageExcerpt: text("homepage_excerpt").notNull(),
  quote: text("quote").notNull().default(""),
  overview: text("overview").notNull(),
  policies: jsonb("policies")
    .$type<Array<{ title: string; detail: string }>>()
    .notNull()
    .default([]),
  target: text("target").notNull().default(""),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const newsItems = pgTable("news_items", {
  id: serial("id").primaryKey(),
  platform: text("platform").notNull().default("twitter"), // twitter | facebook | statement
  authorName: text("author_name").notNull(),
  handle: text("handle").notNull(),
  relativeTime: text("relative_time").notNull().default("Just now"),
  category: text("category").notNull().default("Policy"),
  content: text("content").notNull(),
  likes: text("likes").notNull().default("0"),
  shares: text("shares").notNull().default("0"),
  comments: text("comments").notNull().default("0"),
  imageUrl: text("image_url").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // Rally | Convention | March | Conference | Summit
  title: text("title").notNull(),
  eventDate: text("event_date").notNull(),
  location: text("location").notNull(),
  attendance: text("attendance").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  author: text("author").notNull(),
  year: text("year").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  excerpt: text("excerpt").notNull().default(""),
  color: text("color").notNull().default("#0B0B0B"),
  coverUrl: text("cover_url").notNull().default(""),
  pdfUrl: text("pdf_url").notNull().default(""),
  isFeatured: boolean("is_featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const columns = pgTable("columns", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  author: text("author").notNull(),
  publishedDate: text("published_date").notNull(),
  readingTime: text("reading_time").notNull(),
  category: text("category").notNull(),
  excerpt: text("excerpt").notNull(),
  body: text("body").notNull(),
  imageUrl: text("image_url").notNull().default(""),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  focusKeyword: text("focus_keyword").notNull().default(""),
  ogImage: text("og_image").notNull().default(""),
  canonicalUrl: text("canonical_url").notNull().default(""),
  robots: text("robots").notNull().default("index,follow"),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const journalIssues = pgTable("journal_issues", {
  id: serial("id").primaryKey(),
  issueNumber: integer("issue_number").notNull().unique(),
  title: text("title").notNull(),
  author: text("author").notNull().default("United Pakistan"),
  publishDate: text("publish_date").notNull(),
  topicsCount: integer("topics_count").notNull().default(8),
  pagesCount: integer("pages_count").notNull().default(64),
  summary: text("summary").notNull(),
  coverUrl: text("cover_url").notNull().default(""),
  pdfUrl: text("pdf_url").notNull().default(""),
  color: text("color").notNull().default("#0B0B0B"),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leadershipProfiles = pgTable("leadership_profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  bio: text("bio").notNull().default(""),
  tier: text("tier").notNull().default("working_bureau"),
  photoUrl: text("photo_url").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const socialLinks = pgTable("social_links", {
  id: serial("id").primaryKey(),
  platform: text("platform").notNull().unique(), // facebook | x | instagram | youtube | tiktok
  label: text("label").notNull(),
  handle: text("handle").notNull().default("@unitedpakistan"),
  url: text("url").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const mediaAssets = pgTable("media_assets", {
  id: serial("id").primaryKey(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  url: text("url").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes").notNull().default(0),
  altText: text("alt_text").notNull().default(""),
  folder: text("folder").notNull().default("uploads"),
  uploadedBy: integer("uploaded_by").references(() => adminUsers.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const contactMessages = pgTable("contact_messages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const membershipApplications = pgTable("membership_applications", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  message: text("message").notNull().default(""),
  status: text("status").notNull().default("new"), // new | reviewed | approved
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => adminUsers.id, {
    onDelete: "set null",
  }),
  userEmail: text("user_email").notNull(),
  action: text("action").notNull(), // create | update | delete | login | upload | publish
  resource: text("resource").notNull(),
  resourceId: text("resource_id").notNull().default(""),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  ipAddress: text("ip_address").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  deviceLabel: text("device_label").notNull().default(""),
  before: jsonb("before").$type<Record<string, unknown> | null>(),
  after: jsonb("after").$type<Record<string, unknown> | null>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  youtubeId: text("youtube_id").notNull(),
  kind: text("kind").notNull().default("video"), // video | playlist
  playlistId: text("playlist_id").notNull().default(""),
  description: text("description").notNull().default(""),
  category: text("category").notNull().default("Podcast"),
  leaderName: text("leader_name").notNull().default(""),
  leaderRole: text("leader_role").notNull().default(""),
  leaderPhotoUrl: text("leader_photo_url").notNull().default(""),
  thumbnailUrl: text("thumbnail_url").notNull().default(""),
  duration: text("duration").notNull().default(""),
  publishedDate: text("published_date").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
