import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { isValidResource, RESOURCE_REGISTRY } from "@/lib/admin-registry";
import { recordAudit, requestContext, requireAdmin } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";

export async function GET(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;
  if (!isValidResource(resource)) {
    return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  }

  const auth = await requireAdmin(resource, "read");
  if ("error" in auth) return auth.error;

  const entry = RESOURCE_REGISTRY[resource];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = entry.table as any;

  let rows;
  if (resource === "contact_messages" || resource === "membership_applications" || resource === "audit_logs" || resource === "media_assets") {
    rows = await db.select().from(table).orderBy(desc(table.id));
  } else if ("sortOrder" in table) {
    rows = await db.select().from(table).orderBy(asc(table.sortOrder), asc(table.id));
  } else {
    rows = await db.select().from(table).orderBy(asc(table.id));
  }

  const url = new URL(req.url);
  const statusFilter = url.searchParams.get("status");
  if (statusFilter && (statusFilter === "published" || statusFilter === "draft") && entry.hasStatus) {
    rows = rows.filter((r: Record<string, unknown>) => r.status === statusFilter);
  }

  return NextResponse.json({ data: rows });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const { resource } = await context.params;
  if (!isValidResource(resource)) {
    return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  }
  if (resource === "contact_messages" || resource === "membership_applications" || resource === "audit_logs") {
    return NextResponse.json({ error: "Manual creation is not supported for this resource" }, { status: 405 });
  }

  const auth = await requireAdmin(resource, "create");
  if ("error" in auth) return auth.error;

  const entry = RESOURCE_REGISTRY[resource];
  try {
    const body = await req.json();
    const parsed = entry.createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    let payload: Record<string, unknown> = { ...(parsed.data as Record<string, unknown>) };
    const normalize = (entry as unknown as { normalize?: (value: Record<string, unknown>) => Record<string, unknown> }).normalize;
    if (normalize) payload = normalize(payload);
    // Authors cannot publish directly — force draft if they lack publish permission
    if (entry.hasStatus && payload.status === "published" && !hasPermission(auth.user.role, resource, "publish")) {
      payload.status = "draft";
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = entry.table as any;
    const inserted = await db.insert(table).values(payload);
    const insertId = Number((inserted as unknown as [{ insertId?: number }])[0]?.insertId);
    const [created] = await db.select().from(table).where((await import("drizzle-orm")).eq(table.id, insertId)).limit(1);
    if (!created) throw new Error("Inserted record could not be loaded");

    await recordAudit(
      auth.user,
      "create",
      resource,
      String(created.id),
      { title: payload.title || payload.name || payload.label || payload.sectionKey || "" },
      { ...requestContext(req), after: created as Record<string, unknown> }
    );
    revalidatePath("/", "layout");

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err: unknown) {
    const pgErr = err as { code?: string; cause?: { code?: string }; message?: string };
    const code = pgErr?.code || pgErr?.cause?.code;
    if (code === "23505" || code === "ER_DUP_ENTRY" || code === 1062) {
      return NextResponse.json({ error: "A record with that unique value (slug, email, or issue number) already exists." }, { status: 409 });
    }
    console.error("Create error:", err);
    return NextResponse.json({ error: "Failed to create record" }, { status: 500 });
  }
}
