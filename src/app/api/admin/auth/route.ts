import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, getAdminCode, isAdminAuthenticated } from "@/lib/adminAuth";
import { isGoogleSheetsConfigured } from "@/lib/sheets";

export async function GET() {
  const isAdmin = await isAdminAuthenticated();
  return NextResponse.json({
    isAdmin,
    gsheetsConfigured: isGoogleSheetsConfigured(),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body?.code || "").trim();
    if (code && code === getAdminCode()) {
      const res = NextResponse.json({
        success: true,
        isAdmin: true,
        gsheetsConfigured: isGoogleSheetsConfigured(),
      });
      res.cookies.set(ADMIN_COOKIE_NAME, "authorized", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 12,
      });
      return res;
    }
    return NextResponse.json({ success: false, error: "Kode akses salah." }, { status: 401 });
  } catch {
    return NextResponse.json({ success: false, error: "Request tidak valid." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, isAdmin: false });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}

