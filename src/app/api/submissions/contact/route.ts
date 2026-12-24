import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(160),
  phone: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().email("Valid email address is required").max(200),
  subject: z.string().trim().min(2, "Subject is required").max(240),
  message: z.string().trim().min(5, "Message is required").max(5000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission" },
        { status: 400 }
      );
    }

    const insertResult = await db
      .insert(contactMessages)
      .values({
        name: parsed.data.name,
        phone: parsed.data.phone,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        isRead: false,
      });
    const createdId = Number((insertResult as unknown as { insertId?: number }).insertId);

    return NextResponse.json({ success: true, id: createdId }, { status: 201 });
  } catch (err) {
    console.error("Contact submission error:", err);
    return NextResponse.json({ error: "Unable to send message right now" }, { status: 500 });
  }
}
