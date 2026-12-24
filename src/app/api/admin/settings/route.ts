import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { recordAudit, requestContext, requireAdmin } from "@/lib/auth";
import { validateTheme } from "@/lib/theme";

const ALLOWED_KEYS = new Set([
  "brand",
  "hero_slides",
  "contact",
  "footer",
  "seo_defaults",
  "united_times_banner",
  "theme",
]);

const patchSchema = z.object({
  key: z.string(),
  value: z.record(z.string(), z.unknown()),
});

export async function GET() {
  const auth = await requireAdmin("site_settings", "read");
  if ("error" in auth) return auth.error;

  const rows = await db.select().from(siteSettings);
  const map: Record<string, Record<string, unknown>> = {};
  for (const r of rows) map[r.key] = r.value;
  return NextResponse.json({ data: map });
}

export async function PATCH(req: Request) {
  const auth = await requireAdmin("site_settings", "update");
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success || !ALLOWED_KEYS.has(parsed.data.key)) {
      return NextResponse.json({ error: "Invalid settings key or payload" }, { status: 400 });
    }

    let valueToStore: Record<string, unknown> = parsed.data.value;
    if (parsed.data.key === "theme") {
      const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex colour such as #C53030.");
      const theme = z
        .object({
          base: hex,
          surface: hex,
          accent: hex,
          accent2: hex,
          defaultMode: z.enum(["light", "dark"]).optional().default("light"),
        })
        .safeParse(parsed.data.value);
      if (!theme.success) {
        return NextResponse.json(
          { error: theme.error.issues[0]?.message || "Invalid theme colours" },
          { status: 400 }
        );
      }
      const check = validateTheme(theme.data);
      if (!check.ok) {
        return NextResponse.json({ error: check.issues.join(" "), issues: check.issues }, { status: 400 });
      }
      valueToStore = { ...theme.data };
    }

    const existing = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, parsed.data.key))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(siteSettings)
        .set({ value: valueToStore, updatedAt: new Date() })
        .where(eq(siteSettings.key, parsed.data.key));
    } else {
      await db.insert(siteSettings).values({
        key: parsed.data.key,
        value: valueToStore,
      });
    }

    await recordAudit(auth.user, "update", "site_settings", parsed.data.key, { fields: Object.keys(valueToStore) }, { ...requestContext(req), before: existing[0]?.value ?? null, after: valueToStore });
    revalidatePath("/", "layout");

    return NextResponse.json({ success: true, key: parsed.data.key, value: valueToStore });
  } catch (err) {
    console.error("Settings update error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
