import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  deleteAdminSessionByToken,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await deleteAdminSessionByToken(token);
    }
    const res = NextResponse.json({ success: true });
    clearSessionCookie(res, req);
    return res;
  } catch {
    const res = NextResponse.json({ success: true });
    clearSessionCookie(res, req);
    return res;
  }
}
