import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adminUsers } from "@/db/schema";
import { hashPassword, recordAudit, requestContext, requireAdmin } from "@/lib/auth";

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  email: z.string().trim().email().max(200).optional(),
  password: z.string().min(8).max(200).optional().or(z.literal("")),
  role: z.enum(["super_admin", "editor", "author", "viewer"]).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("admin_users", "update");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  try {
    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
    }

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (parsed.data.name !== undefined) update.name = parsed.data.name;
    if (parsed.data.email !== undefined) update.email = parsed.data.email.toLowerCase();
    if (parsed.data.role !== undefined) update.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) update.isActive = parsed.data.isActive;
    if (parsed.data.password) update.passwordHash = await hashPassword(parsed.data.password);

    await db.update(adminUsers).set(update).where(eq(adminUsers.id, id));
    const [updated] = await db
      .select({
        id: adminUsers.id,
        name: adminUsers.name,
        email: adminUsers.email,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
        lastLoginAt: adminUsers.lastLoginAt,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, id))
      .limit(1);

    if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
    await recordAudit(auth.user, "update", "admin_users", String(id), { role: updated.role, isActive: updated.isActive }, requestContext(req));

    return NextResponse.json({ data: updated });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("admin_users", "delete");
  if ("error" in auth) return auth.error;

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  if (id === auth.user.id) {
    return NextResponse.json({ error: "You cannot delete your own active account." }, { status: 400 });
  }

  const [deleted] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
  if (!deleted) return NextResponse.json({ error: "User not found" }, { status: 404 });
  await db.delete(adminUsers).where(eq(adminUsers.id, id));
  await recordAudit(auth.user, "delete", "admin_users", String(id), {}, { ...requestContext(req), before: deleted as unknown as Record<string, unknown> });
  return NextResponse.json({ success: true });
}
