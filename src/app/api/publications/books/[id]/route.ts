import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { books } from "@/db/schema";

function escapePdfText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length <= maxChars) {
      current = (current + " " + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildBookPdf(book: {
  title: string;
  author: string;
  year: string;
  category: string;
  description: string;
}): Buffer {
  const lines = [
    "UNITED PAKISTAN - MOVEMENT LIBRARY",
    "",
    book.title,
    `By ${book.author}  |  ${book.category}  |  ${book.year}`,
    "------------------------------------------------------------",
    "",
    ...wrapLines(book.description || book.title, 78),
    "",
    "------------------------------------------------------------",
    "Read the full edition on the United Pakistan website.",
    "Published by United Pakistan (info@unitedpakistan.pk)",
    "Islamabad, Pakistan  |  +92-51-1234-5678",
    "A movement for justice, equality, and systemic reform.",
  ];

  const textOps = lines
    .map((line, i) => {
      const size = i === 2 ? 20 : i === 3 ? 12 : i === 0 ? 13 : 11;
      return `BT /F1 ${size} Tf 54 ${770 - i * 24} Td (${escapePdfText(line)}) Tj ET`;
    })
    .join("\n");

  const objects: string[] = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${Buffer.byteLength(textOps, "utf8")} >> stream\n${textOps}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >> endobj",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj + "\n";
  }
  const xrefPos = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid book id" }, { status: 400 });
  }

  const rows = await db.select().from(books).where(eq(books.id, id)).limit(1);
  const book = rows[0];
  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  // A real uploaded PDF takes priority (local media or absolute URL).
  if (book.pdfUrl && (book.pdfUrl.startsWith("/") || book.pdfUrl.startsWith("http"))) {
    return NextResponse.redirect(new URL(book.pdfUrl, req.url));
  }

  const pdfBuffer = buildBookPdf(book);
  const fileSlug = book.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || `book-${book.id}`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="united-pakistan-${fileSlug}.pdf"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
