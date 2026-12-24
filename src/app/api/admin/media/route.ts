import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { recordAudit, requestContext, requireAdmin } from "@/lib/auth";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 10 * 1024 * 1024; // 10MB

export async function GET() {
  const auth = await requireAdmin("media_assets", "read");
  if ("error" in auth) return auth.error;

  const rows = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.id));
  return NextResponse.json({ data: rows });
}

export async function POST(req: Request) {
  const auth = await requireAdmin("media_assets", "create");
  if ("error" in auth) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const altText = String(formData.get("altText") || "").trim().slice(0, 300);
    const folder = String(formData.get("folder") || "uploads").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "uploads";

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a file to upload." }, { status: 400 });
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, PDF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 10 MB limit." }, { status: 400 });
    }

    const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });
    const destPath = path.resolve(uploadsDir, safeName);
    if (!destPath.startsWith(uploadsDir + path.sep)) {
      return NextResponse.json({ error: "Invalid destination" }, { status: 400 });
    }

    const arrayBuf = await file.arrayBuffer();
    await fs.writeFile(destPath, Buffer.from(arrayBuf));

    const url = `/api/uploads/${safeName}`;
    const inserted = await db
      .insert(mediaAssets)
      .values({
        filename: safeName,
        originalName: file.name.slice(0, 200),
        url,
        mimeType: file.type,
        sizeBytes: file.size,
        altText: altText || file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
        folder,
        uploadedBy: auth.user.id,
      });
    const assetId = Number((inserted as unknown as [{ insertId?: number }])[0]?.insertId);
    const [asset] = await db.select().from(mediaAssets).where((await import("drizzle-orm")).eq(mediaAssets.id, assetId)).limit(1);
    if (!asset) throw new Error("Uploaded media record could not be loaded");

    await recordAudit(
      auth.user,
      "upload",
      "media_assets",
      String(asset.id),
      { filename: safeName, mimeType: file.type },
      { ...requestContext(req), after: asset as unknown as Record<string, unknown> }
    );

    return NextResponse.json({ data: asset }, { status: 201 });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
