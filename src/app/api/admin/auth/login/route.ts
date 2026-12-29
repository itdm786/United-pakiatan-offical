import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import {
  attachSessionCookie,
  createAdminSession,
  recordAudit,
  requestContext,
  verifyPassword,
} from "@/lib/auth";
import {
  getClientIp,
  isIpBlocked,
  recordFailedAdminLogin,
  recordSuccessfulAdminLogin,
} from "@/lib/security-monitor";

const loginSchema = z.object({
  email: z.string().trim().email().max(200),
  password: z.string().min(1).max(200),
});

export async function POST(req: Request) {
  const ipAddress = getClientIp(req);
  try {
    if (await isIpBlocked(ipAddress)) {
      return NextResponse.json(
        { error: "Too many failed attempts. Try again later." },
        { status: 429, headers: { "Retry-After": "1800" } }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const rows = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    const user = rows[0];
    if (!user || !user.isActive) {
      await recordFailedAdminLogin(ipAddress, email);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      await recordFailedAdminLogin(ipAddress, email);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    await db
      .update(adminUsers)
      .set({ lastLoginAt: new Date() })
      .where(eq(adminUsers.id, user.id));

    const { token, expiresAt } = await createAdminSession(user.id);
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    await recordAudit(sessionUser, "login", "auth", String(user.id), {}, requestContext(req));
    await recordSuccessfulAdminLogin(ipAddress, user.email);

    const res = NextResponse.json({ user: sessionUser });
    attachSessionCookie(res, token, expiresAt, req);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Authentication service error." }, { status: 500 });
  }
}
