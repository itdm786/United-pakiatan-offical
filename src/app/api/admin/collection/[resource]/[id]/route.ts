import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { homepageSections } from "@/db/schema";
import { isValidResource, RESOURCE_REGISTRY } from "@/lib/admin-registry";
import { recordAudit, requestContext, requireAdmin } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id: rawId } = await context.params;
  if (!isValidResource(resource)) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const auth = await requireAdmin(resource, "read");
  if ("error" in auth) return auth.error;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = RESOURCE_REGISTRY[resource].table as any;
  const rows = await db.select().from(table).where(eq(table.id, id)).limit(1);
  if (!rows[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ data: rows[0] });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id: rawId } = await context.params;
  if (!isValidResource(resource)) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  if (resource === "audit_logs") return NextResponse.json({ error: "Audit logs are immutable" }, { status: 405 });
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const auth = await requireAdmin(resource, "update");
  if ("error" in auth) return auth.error;

  const entry = RESOURCE_REGISTRY[resource];
  try {
    const body = (await req.json()) as Record<string, unknown>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const partialSchema = (entry.createSchema as any).partial();
    const parsed = partialSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Validation failed" },
        { status: 400 }
      );
    }

    // Only the fields the editor actually sent may change; schema defaults must
    // never overwrite stored values on a partial update.
    const provided = new Set(Object.keys(body ?? {}));
    let payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(parsed.data as Record<string, unknown>)) {
      if (provided.has(key) && value !== undefined) payload[key] = value;
    }
    const normalize = (entry as unknown as { normalize?: (value: Record<string, unknown>) => Record<string, unknown> }).normalize;
    if (normalize) payload = normalize(payload);
    if (entry.hasStatus && payload.status === "published" && !hasPermission(auth.user.role, resource, "publish")) {
      return NextResponse.json(
        { error: "Only Editors and Super Admins can publish content. Save as draft instead." },
        { status: 403 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = entry.table as any;
    if ("updatedAt" in table) {
      payload.updatedAt = new Date();
    }

    const beforeRows = (await db.select().from(table).where(eq(table.id, id)).limit(1)) as Array<Record<string, unknown>>;
    await db.update(table).set(payload).where(eq(table.id, id));
    const [updated] = await db.select().from(table).where(eq(table.id, id)).limit(1);
    if (!updated) return NextResponse.json({ error: "Record not found" }, { status: 404 });

    await recordAudit(
      auth.user,
      payload.status === "published" ? "publish" : "update",
      resource,
      String(id),
      { fields: Object.keys(payload), title: updated.title || updated.name || updated.label || "" },
      { ...requestContext(req), before: beforeRows[0] ?? null, after: updated as Record<string, unknown> }
    );
    revalidatePath("/", "layout");

    return NextResponse.json({ data: updated });
  } catch (err: unknown) {
    const pgErr = err as { code?: string; cause?: { code?: string } };
    const code = pgErr?.code || pgErr?.cause?.code;
    if (code === "23505" || code === "ER_DUP_ENTRY" || code === 1062) {
      return NextResponse.json({ error: "Duplicate unique value" }, { status: 409 });
    }
    console.error("Update error:", err);
    return NextResponse.json({ error: "Failed to update record" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ resource: string; id: string }> }
) {
  const { resource, id: rawId } = await context.params;
  if (!isValidResource(resource)) return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  if (resource === "audit_logs" || resource === "pages") {
    return NextResponse.json({ error: "Core structural records cannot be deleted — edit or set to draft instead." }, { status: 405 });
  }
  const id = parseId(rawId);
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  const auth = await requireAdmin(resource, "delete");
  if ("error" in auth) return auth.error;

  // Original homepage bands are protected; custom sections added from the CMS may be removed.
  if (resource === "homepage_sections") {
    const CORE_SECTIONS = new Set([
      "hero", "about", "ideologies", "history", "roadmap", "manifesto", "news",
      "gallery", "books", "columns", "united_times", "leadership", "videos", "cta",
    ]);
    const existing = (await db
      .select({ sectionKey: homepageSections.sectionKey })
      .from(homepageSections)
      .where(eq(homepageSections.id, id))
      .limit(1)) as Array<{ sectionKey: string }>;
    if (existing[0] && CORE_SECTIONS.has(existing[0].sectionKey)) {
      return NextResponse.json(
        { error: "Original homepage sections cannot be deleted — hide them with the Show/Hide toggle instead." },
        { status: 405 }
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = RESOURCE_REGISTRY[resource].table as any;
  const beforeRows = (await db.select().from(table).where(eq(table.id, id)).limit(1)) as Array<Record<string, unknown>>;
  const deleted = beforeRows[0];
  if (!deleted) return NextResponse.json({ error: "Record not found" }, { status: 404 });
  await db.delete(table).where(eq(table.id, id));

  await recordAudit(
    auth.user,
    "delete",
    resource,
    String(id),
    { title: deleted.title || deleted.name || deleted.label || "" },
    { ...requestContext(req), before: beforeRows[0] ?? null }
  );
  revalidatePath("/", "layout");

  return NextResponse.json({ success: true, id });
}
