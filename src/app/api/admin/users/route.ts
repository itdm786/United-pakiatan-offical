import { NextResponse } from "next/server";
import { z } from "zod";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { hashPassword, recordAudit, requestContext, requireAdmin } from "@/lib/auth";

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  role: z.enum(["super_admin", "editor", "author", "viewer"]),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const auth = await requireAdmin("admin_users", "read");
  if ("error" in auth) return auth.error;

  const rows = await db
    .select({
      id: adminUsers.id,
      name: adminUsers.name,
      email: adminUsers.email,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
      lastLoginAt: adminUsers.lastLoginAt,
      createdAt: adminUsers.createdAt,
    })
    .from(adminUsers)
    .orderBy(asc(adminUsers.id));

  return NextResponse.json({ data: rows });
}

export async function POST(req: Request) {
  const auth = await requireAdmin("admin_users", "create");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid user data" },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const inserted = await db
      .insert(adminUsers)
      .values({
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        passwordHash,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
      });
    const userId = Number((inserted as unknown as [{ insertId?: number }])[0]?.insertId);
    const [created] = await db
      .select({
        id: adminUsers.id,
        name: adminUsers.name,
        email: adminUsers.email,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
        createdAt: adminUsers.createdAt,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, userId))
      .limit(1);
    if (!created) throw new Error("Created admin account could not be loaded");

    await recordAudit(
      auth.user,
      "create",
      "admin_users",
      String(created.id),
      { email: created.email, role: created.role },
      { ...requestContext(req), after: { email: created.email, role: created.role } }
    );

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    const pgErr = err as { code?: string; cause?: { code?: string } };
    if (["23505", "ER_DUP_ENTRY", 1062].includes((pgErr?.code || pgErr?.cause?.code) as never)) {
      return NextResponse.json({ error: "An admin account with this email already exists." }, { status: 409 });
    }
    console.error("Create admin user error:", err);
    return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 });
  }
}
