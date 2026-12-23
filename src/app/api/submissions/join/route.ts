import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { membershipApplications } from "@/db/schema";

const joinSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(160),
  email: z.string().trim().email("Valid email address is required").max(200),
  phone: z.string().trim().min(6, "Phone number is required").max(40),
  message: z.string().trim().max(2000).optional().default(""),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid submission" },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(membershipApplications)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        phone: parsed.data.phone,
        message: parsed.data.message,
        status: "new",
      })
      .returning({ id: membershipApplications.id, createdAt: membershipApplications.createdAt });

    return NextResponse.json({ success: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error("Join submission error:", err);
    return NextResponse.json({ error: "Unable to submit application right now" }, { status: 500 });
  }
}
