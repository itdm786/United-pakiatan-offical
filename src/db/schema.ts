import {
  mysqlTable,
  int,
  varchar,
  text,
  boolean,
  timestamp,
  json,
  mediumtext,
} from "drizzle-orm/mysql-core";

export const adminUsers = mysqlTable("admin_users", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  email: varchar("email", { length: 191 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("viewer"), // super_admin | editor | author | viewer
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const adminSessions = mysqlTable("admin_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id")
    .notNull()
    .references(() => adminUsers.id, { onDelete: "cascade" }),
  tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const siteSettings = mysqlTable("site_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 191 }).notNull().unique(), // brand | contact | footer | seo_defaults | united_times_banner
  value: json("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const menuItems = mysqlTable("menu_items", {
  id: int("id").autoincrement().primaryKey(),
  location: text("location").notNull().default("header"), // header | footer
  groupKey: text("group_key").notNull(), // home | about | vision | publications | media
  groupLabel: text("group_label").notNull(),
  label: text("label").notNull(),
  href: text("href").notNull(),
  description: text("description").notNull().default(""),
  groupOrder: int("group_order").notNull().default(0),
  sortOrder: int("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const homepageSections = mysqlTable("homepage_sections", {
  id: int("id").autoincrement().primaryKey(),
  sectionKey: varchar("section_key", { length: 191 }).notNull().unique(),
  eyebrow: text("eyebrow").notNull().default(""),
  heading: text("heading").notNull().default(""),
  accent: text("accent").notNull().default(""),
  description: text("description").notNull().default(""),
  buttonLabel: text("button_label").notNull().default(""),
  buttonHref: text("button_href").notNull().default(""),
  secondaryButtonLabel: text("secondary_button_label").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"), // published | draft
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const pages = mysqlTable("pages", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  title: text("title").notNull(),
  heroTag: text("hero_tag").notNull().default(""),
  heroTitle: text("hero_title").notNull().default(""),
  heroAccent: text("hero_accent").notNull().default(""),
  heroSubtitle: text("hero_subtitle").notNull().default(""),
  heroImage: text("hero_image").notNull().default(""),
  content: json("content").$type<Record<string, unknown>>().notNull().default({}),
  seoTitle: text("seo_title").notNull().default(""),
  seoDescription: text("seo_description").notNull().default(""),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const statistics = mysqlTable("statistics", {
  id: int("id").autoincrement().primaryKey(),
  scope: text("scope").notNull().default("home"), // home | about | gallery
  value: text("value").notNull(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const ideologies = mysqlTable("ideologies", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  title: text("title").notNull(),
  shortDescription: text("short_description").notNull(),
  longDescription: text("long_description").notNull(),
  pillars: json("pillars").$type<string[]>().notNull().default([]),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const historyMilestones = mysqlTable("history_milestones", {
  id: int("id").autoincrement().primaryKey(),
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
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const roadmapPhases = mysqlTable("roadmap_phases", {
  id: int("id").autoincrement().primaryKey(),
  phaseLabel: text("phase_label").notNull(),
  phaseNumber: int("phase_number").notNull(),
  title: text("title").notNull(),
  period: text("period").notNull(),
  summary: text("summary").notNull(),
  phaseStatus: text("phase_status").notNull().default("upcoming"), // active | upcoming | completed
  goals: json("goals").$type<string[]>().notNull().default([]),
  kpis: json("kpis")
    .$type<Array<{ label: string; current: string; target: string }>>()
    .notNull()
    .default([]),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const manifestoTopics = mysqlTable("manifesto_topics", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
  title: text("title").notNull(),
  homepageExcerpt: text("homepage_excerpt").notNull(),
  quote: text("quote").notNull().default(""),
  overview: text("overview").notNull(),
  policies: json("policies")
    .$type<Array<{ title: string; detail: string }>>()
    .notNull()
    .default([]),
  target: text("target").notNull().default(""),
  color: text("color").notNull().default("#0B0B0B"),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const newsItems = mysqlTable("news_items", {
  id: int("id").autoincrement().primaryKey(),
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
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const events = mysqlTable("events", {
  id: int("id").autoincrement().primaryKey(),
  type: text("type").notNull(), // Rally | Convention | March | Conference | Summit
  title: text("title").notNull(),
  eventDate: text("event_date").notNull(),
  location: text("location").notNull(),
  attendance: text("attendance").notNull(),
  description: text("description").notNull(),
  imageUrl: text("image_url").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const books = mysqlTable("books", {
  id: int("id").autoincrement().primaryKey(),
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
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const columns = mysqlTable("columns", {
  id: int("id").autoincrement().primaryKey(),
  slug: varchar("slug", { length: 191 }).notNull().unique(),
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
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const journalIssues = mysqlTable("journal_issues", {
  id: int("id").autoincrement().primaryKey(),
  issueNumber: int("issue_number").notNull().unique(),
  title: text("title").notNull(),
  author: text("author").notNull().default("United Pakistan"),
  publishDate: text("publish_date").notNull(),
  topicsCount: int("topics_count").notNull().default(8),
  pagesCount: int("pages_count").notNull().default(64),
  summary: text("summary").notNull(),
  coverUrl: text("cover_url").notNull().default(""),
  pdfUrl: text("pdf_url").notNull().default(""),
  color: text("color").notNull().default("#0B0B0B"),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const leadershipProfiles = mysqlTable("leadership_profiles", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  bio: text("bio").notNull().default(""),
  tier: text("tier").notNull().default("working_bureau"),
  photoUrl: text("photo_url").notNull().default(""),
  isFeaturedHome: boolean("is_featured_home").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const socialLinks = mysqlTable("social_links", {
  id: int("id").autoincrement().primaryKey(),
  platform: varchar("platform", { length: 191 }).notNull().unique(), // facebook | x | instagram | youtube | tiktok
  label: text("label").notNull(),
  handle: text("handle").notNull().default("@unitedpakistan"),
  url: text("url").notNull(),
  sortOrder: int("sort_order").notNull().default(0),
  isVisible: boolean("is_visible").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const mediaAssets = mysqlTable("media_assets", {
  id: int("id").autoincrement().primaryKey(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  url: text("url").notNull(),
  fileData: mediumtext("file_data"),
  mimeType: text("mime_type").notNull(),
  sizeBytes: int("size_bytes").notNull().default(0),
  altText: text("alt_text").notNull().default(""),
  folder: text("folder").notNull().default("uploads"),
  uploadedBy: int("uploaded_by").references(() => adminUsers.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const contactMessages = mysqlTable("contact_messages", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().default(""),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const membershipApplications = mysqlTable("membership_applications", {
  id: int("id").autoincrement().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  message: text("message").notNull().default(""),
  status: text("status").notNull().default("new"), // new | reviewed | approved
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").references(() => adminUsers.id, {
    onDelete: "set null",
  }),
  userEmail: text("user_email").notNull(),
  action: text("action").notNull(), // create | update | delete | login | upload | publish
  resource: text("resource").notNull(),
  resourceId: text("resource_id").notNull().default(""),
  details: json("details").$type<Record<string, unknown>>().notNull().default({}),
  ipAddress: text("ip_address").notNull().default(""),
  userAgent: text("user_agent").notNull().default(""),
  deviceLabel: text("device_label").notNull().default(""),
  before: json("before").$type<Record<string, unknown> | null>(),
  after: json("after").$type<Record<string, unknown> | null>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const securityEvents = mysqlTable("security_events", {
  id: int("id").autoincrement().primaryKey(),
  eventType: varchar("event_type", { length: 64 }).notNull(),
  ipAddress: varchar("ip_address", { length: 45 }).notNull(),
  email: varchar("email", { length: 191 }),
  details: json("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const securityIpBlocks = mysqlTable("security_ip_blocks", {
  id: int("id").autoincrement().primaryKey(),
  ipAddress: varchar("ip_address", { length: 45 }).notNull().unique(),
  reason: varchar("reason", { length: 191 }).notNull(),
  blockedUntil: timestamp("blocked_until").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const videos = mysqlTable("videos", {
  id: int("id").autoincrement().primaryKey(),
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
  sortOrder: int("sort_order").notNull().default(0),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
