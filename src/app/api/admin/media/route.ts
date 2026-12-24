import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { mediaAssets } from "@/db/schema";
import { recordAudit, requestContext, requireAdmin } from "@/lib/auth";

const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/x-icon": ".ico",
  "image/vnd.microsoft.icon": ".ico",
  "application/pdf": ".pdf",
};
const MAX_BYTES = 4 * 1024 * 1024; // 4MB to stay within serverless request limits

export async function GET() {
  const auth = await requireAdmin("media_assets", "read");
  if ("error" in auth) return auth.error;

  const rows = await db.select({
    id: mediaAssets.id,
    filename: mediaAssets.filename,
    originalName: mediaAssets.originalName,
    url: mediaAssets.url,
    mimeType: mediaAssets.mimeType,
    sizeBytes: mediaAssets.sizeBytes,
    altText: mediaAssets.altText,
    folder: mediaAssets.folder,
    uploadedBy: mediaAssets.uploadedBy,
    createdAt: mediaAssets.createdAt,
  }).from(mediaAssets).orderBy(desc(mediaAssets.id));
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
        { error: "Unsupported file type. Allowed: JPG, PNG, WEBP, GIF, ICO, PDF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 4 MB limit." }, { status: 400 });
    }

    const safeName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const arrayBuf = await file.arrayBuffer();
    const fileData = Buffer.from(arrayBuf).toString("base64");
    const url = `/api/uploads/${safeName}`;
    const insertResult = await db
      .insert(mediaAssets)
      .values({
        filename: safeName,
        originalName: file.name.slice(0, 200),
        url,
        fileData,
        mimeType: file.type,
        sizeBytes: file.size,
        altText: altText || file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
        folder,
        uploadedBy: auth.user.id,
      });
    const assetId = Number((insertResult as unknown as { insertId?: number }).insertId);
    const [asset] = await db.select({
      id: mediaAssets.id,
      filename: mediaAssets.filename,
      originalName: mediaAssets.originalName,
      url: mediaAssets.url,
      mimeType: mediaAssets.mimeType,
      sizeBytes: mediaAssets.sizeBytes,
      altText: mediaAssets.altText,
      folder: mediaAssets.folder,
      uploadedBy: mediaAssets.uploadedBy,
      createdAt: mediaAssets.createdAt,
    }).from(mediaAssets).where(eq(mediaAssets.id, assetId)).limit(1);
    if (!asset) throw new Error("Uploaded media record could not be read back");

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
