import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, adminUsers, auditLogs } from "@/db/schema";
import { hasPermission, type AdminAction } from "./rbac";

export const SESSION_COOKIE_NAME = "up_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createAdminSession(userId: number): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(adminSessions).values({
    userId,
    tokenHash,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function deleteAdminSessionByToken(token: string): Promise<void> {
  const tokenHash = hashToken(token);
  await db.delete(adminSessions).where(eq(adminSessions.tokenHash, tokenHash));
}

export function isHttpsRequest(req: Request): boolean {
  const forwarded = req.headers.get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function attachSessionCookie(res: NextResponse, token: string, expiresAt: Date, req: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || isHttpsRequest(req),
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse, req: Request) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" || isHttpsRequest(req),
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentAdmin(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const tokenHash = hashToken(token);
    const now = new Date();
    const rows = await db
      .select({
        id: adminUsers.id,
        name: adminUsers.name,
        email: adminUsers.email,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
      })
      .from(adminSessions)
      .innerJoin(adminUsers, eq(adminSessions.userId, adminUsers.id))
      .where(and(eq(adminSessions.tokenHash, tokenHash), gt(adminSessions.expiresAt, now)))
      .limit(1);

    const user = rows[0];
    if (!user || !user.isActive) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireAdmin(
  resource?: string,
  action: AdminAction = "read"
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const user = await getCurrentAdmin();
  if (!user) {
    return {
      error: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }
  if (resource && !hasPermission(user.role, resource, action)) {
    return {
      error: NextResponse.json(
        { error: "You do not have permission to perform this action" },
        { status: 403 }
      ),
    };
  }
  return { user };
}

export interface AuditContext {
  ipAddress?: string;
  userAgent?: string;
  deviceLabel?: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

/** Derives a readable device/browser label from a request without exposing the raw UA in the UI. */
export function requestContext(req?: Request): AuditContext {
  if (!req) return {};
  const forwarded = req.headers.get("x-forwarded-for");
  const ip = (forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "").slice(0, 64);
  const ua = (req.headers.get("user-agent") || "").slice(0, 500);
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Android/i.test(ua)
      ? "Android"
      : /iPhone|iPad|iOS/i.test(ua)
        ? "iOS / iPhone"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS / MacBook"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Unknown OS";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/")
      ? "Chrome"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Safari/")
          ? "Safari"
          : "Unknown browser";
  const device = /Mobile|Android|iPhone/i.test(ua) ? "Mobile" : "Laptop / Desktop";
  return {
    ipAddress: ip || "local",
    userAgent: ua,
    deviceLabel: `${device} · ${os} · ${browser}`,
  };
}

export async function recordAudit(
  user: SessionUser,
  action: string,
  resource: string,
  resourceId = "",
  details: Record<string, unknown> = {},
  context: AuditContext = {}
) {
  try {
    await db.insert(auditLogs).values({
      userId: user.id,
      userEmail: user.email,
      action,
      resource,
      resourceId,
      details,
      ipAddress: context.ipAddress || "local",
      userAgent: context.userAgent || "",
      deviceLabel: context.deviceLabel || "Unknown device",
      before: context.before ?? null,
      after: context.after ?? null,
    });
  } catch {
    // Non-blocking audit logging; never break the user's request.
  }
}
