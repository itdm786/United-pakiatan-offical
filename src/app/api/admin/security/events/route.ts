import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getActiveIpBlocks, getRecentSecurityEvents } from "@/lib/security-monitor";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  if (auth.user.role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access required." }, { status: 403 });
  }

  const [events, blockedIps] = await Promise.all([
    getRecentSecurityEvents(100),
    getActiveIpBlocks(),
  ]);
  return NextResponse.json({ events, blockedIps });
}
