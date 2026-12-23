import { NextResponse } from "next/server";
import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  books,
  columns,
  contactMessages,
  events,
  journalIssues,
  leadershipProfiles,
  mediaAssets,
  membershipApplications,
  newsItems,
  pages,
  adminUsers,
} from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  const auth = await requireAdmin("dashboard", "read");
  if ("error" in auth) return auth.error;

  const [
    [{ value: totalMemberships }],
    [{ value: newMemberships }],
    [{ value: totalMessages }],
    [{ value: unreadMessages }],
    [{ value: totalNews }],
    [{ value: draftNews }],
    [{ value: totalEvents }],
    [{ value: totalBooks }],
    [{ value: totalColumns }],
    [{ value: draftColumns }],
    [{ value: totalIssues }],
    [{ value: totalLeadership }],
    [{ value: totalPages }],
    [{ value: totalMedia }],
    [{ value: totalAdmins }],
    recentLogs,
  ] = await Promise.all([
    db.select({ value: count() }).from(membershipApplications),
    db.select({ value: count() }).from(membershipApplications).where(eq(membershipApplications.status, "new")),
    db.select({ value: count() }).from(contactMessages),
    db.select({ value: count() }).from(contactMessages).where(eq(contactMessages.isRead, false)),
    db.select({ value: count() }).from(newsItems),
    db.select({ value: count() }).from(newsItems).where(eq(newsItems.status, "draft")),
    db.select({ value: count() }).from(events),
    db.select({ value: count() }).from(books),
    db.select({ value: count() }).from(columns),
    db.select({ value: count() }).from(columns).where(eq(columns.status, "draft")),
    db.select({ value: count() }).from(journalIssues),
    db.select({ value: count() }).from(leadershipProfiles),
    db.select({ value: count() }).from(pages),
    db.select({ value: count() }).from(mediaAssets),
    db.select({ value: count() }).from(adminUsers),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(12),
  ]);

  return NextResponse.json({
    counts: {
      memberships: Number(totalMemberships),
      newMemberships: Number(newMemberships),
      messages: Number(totalMessages),
      unreadMessages: Number(unreadMessages),
      news: Number(totalNews),
      draftNews: Number(draftNews),
      events: Number(totalEvents),
      books: Number(totalBooks),
      columns: Number(totalColumns),
      draftColumns: Number(draftColumns),
      issues: Number(totalIssues),
      leadership: Number(totalLeadership),
      pages: Number(totalPages),
      media: Number(totalMedia),
      admins: Number(totalAdmins),
    },
    recentLogs,
  });
}
