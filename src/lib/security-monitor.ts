import { and, desc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { securityEvents, securityIpBlocks } from "@/db/schema";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const BLOCK_DURATION_MS = 30 * 60 * 1000;
const FAILED_LOGIN_LIMIT = 5;

export function getClientIp(req: Request): string {
  // On Vercel, x-real-ip is set by the trusted edge. x-forwarded-for is a fallback.
  const candidate =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";
  const ip = candidate.trim().replace(/^\[|\]$/g, "").slice(0, 45);
  return ip && ip !== "unknown" ? ip : "unknown";
}

export async function isIpBlocked(ipAddress: string): Promise<boolean> {
  if (ipAddress === "unknown") return false;
  try {
    const rows = await db
      .select({ id: securityIpBlocks.id })
      .from(securityIpBlocks)
      .where(and(eq(securityIpBlocks.ipAddress, ipAddress), gt(securityIpBlocks.blockedUntil, new Date())))
      .limit(1);
    return rows.length > 0;
  } catch (error) {
    // Keep authentication available during rollout if the security tables have not yet been migrated.
    console.error("IP block lookup unavailable; run npm run db:push:", error);
    return false;
  }
}

async function sendSecurityAlert(title: string, details: Record<string, unknown>) {
  const webhook = process.env.SECURITY_ALERT_WEBHOOK_URL;
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: title,
        content: title,
        embeds: [{ title, fields: Object.entries(details).map(([name, value]) => ({ name, value: String(value).slice(0, 900), inline: true })) }],
      }),
      cache: "no-store",
    });
  } catch (error) {
    console.error("Security alert delivery failed:", error);
  }
}

export async function recordSecurityEvent(
  eventType: string,
  ipAddress: string,
  email?: string,
  details: Record<string, unknown> = {},
  alert = false
) {
  try {
    await db.insert(securityEvents).values({
      eventType,
      ipAddress,
      email: email || null,
      details,
    });
  } catch (error) {
    console.error("Security event could not be stored:", error);
  }
  if (alert) await sendSecurityAlert(`United Pakistan security alert: ${eventType}`, { ipAddress, email: email || "unknown", ...details });
}

export async function recordFailedAdminLogin(ipAddress: string, email: string) {
  await recordSecurityEvent("admin_login_failed", ipAddress, email);
  if (ipAddress === "unknown") return { blocked: false };

  try {
    const since = new Date(Date.now() - LOGIN_WINDOW_MS);
    const recentFailures = await db
      .select({ id: securityEvents.id })
      .from(securityEvents)
      .where(and(
        eq(securityEvents.ipAddress, ipAddress),
        eq(securityEvents.eventType, "admin_login_failed"),
        gt(securityEvents.createdAt, since)
      ))
      .limit(FAILED_LOGIN_LIMIT);

    if (recentFailures.length < FAILED_LOGIN_LIMIT) return { blocked: false };

    const blockedUntil = new Date(Date.now() + BLOCK_DURATION_MS);
    await db.insert(securityIpBlocks).values({
      ipAddress,
      reason: "5 or more failed admin logins within 15 minutes",
      blockedUntil,
    }).onDuplicateKeyUpdate({
      set: {
        reason: "Repeated failed admin login attempts",
        blockedUntil,
      },
    });
    await recordSecurityEvent("admin_ip_auto_blocked", ipAddress, email, {
      failedAttempts: recentFailures.length,
      blockedUntil: blockedUntil.toISOString(),
    }, true);
    return { blocked: true, blockedUntil };
  } catch (error) {
    // Failed-login handling must not turn an invalid password response into a server error.
    console.error("Failed-login monitoring unavailable; run npm run db:push:", error);
    return { blocked: false };
  }
}

export async function recordSuccessfulAdminLogin(ipAddress: string, email: string) {
  await recordSecurityEvent("admin_login_success", ipAddress, email, {}, true);
}

export async function getRecentSecurityEvents(limit = 100) {
  return db.select().from(securityEvents).orderBy(desc(securityEvents.createdAt)).limit(limit);
}

export async function getActiveIpBlocks() {
  return db
    .select()
    .from(securityIpBlocks)
    .where(gt(securityIpBlocks.blockedUntil, new Date()))
    .orderBy(desc(securityIpBlocks.createdAt));
}
