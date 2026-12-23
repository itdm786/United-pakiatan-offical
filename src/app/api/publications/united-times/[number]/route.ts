import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { journalIssues } from "@/db/schema";

function escapePdfText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)").replace(/[^\x20-\x7E]/g, " ");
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

function buildMinimalPdf(issue: {
  issueNumber: number;
  title: string;
  publishDate: string;
  topicsCount: number;
  pagesCount: number;
  summary: string;
}): Buffer {
  const lines = [
    "UNITED PAKISTAN - OFFICIAL QUARTERLY JOURNAL",
    "UNITED TIMES",
    "",
    `Issue ${issue.issueNumber}: ${issue.title}`,
    `Published: ${issue.publishDate}  |  ${issue.topicsCount} topics  |  ${issue.pagesCount} pages`,
    "------------------------------------------------------------",
    "",
    ...wrapLines(issue.summary, 76),
    "",
    "------------------------------------------------------------",
    "Published by United Pakistan (info@unitedpakistan.pk)",
    "Islamabad, Pakistan  |  +92-51-1234-5678",
    "Note: Upload a full PDF edition in the United Pakistan Admin Panel to replace this edition digest.",
  ];

  const textOps = lines
    .map((line, i) => `BT /F1 ${i === 1 ? 22 : i === 3 ? 16 : 11} Tf 54 ${760 - i * 22} Td (${escapePdfText(line)}) Tj ET`)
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
  context: { params: Promise<{ number: string }> }
) {
  const { number } = await context.params;
  const issueNum = Number(number);
  if (!Number.isInteger(issueNum) || issueNum < 1) {
    return NextResponse.json({ error: "Invalid issue number" }, { status: 400 });
  }

  const rows = await db
    .select()
    .from(journalIssues)
    .where(and(eq(journalIssues.issueNumber, issueNum), eq(journalIssues.status, "published")))
    .limit(1);

  const issue = rows[0];
  if (!issue) {
    return NextResponse.json({ error: "Issue not found" }, { status: 404 });
  }

  if (issue.pdfUrl && (issue.pdfUrl.startsWith("/") || issue.pdfUrl.startsWith("https://"))) {
    return NextResponse.redirect(new URL(issue.pdfUrl, req.url));
  }

  const pdfBuffer = buildMinimalPdf(issue);
  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="united-times-issue-${issue.issueNumber}.pdf"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
