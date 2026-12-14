import { NextResponse } from "next/server";
import {
  SURVEY_COOKIE_NAME,
  getSurveyAccessCode,
  getSurveySessionToken,
  isSurveyAuthorized,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authorized = await isSurveyAuthorized();
  return NextResponse.json({ authorized });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const code = String(body?.code || "").trim();
    const expected = getSurveyAccessCode();

    if (code && code.toUpperCase() === expected.toUpperCase()) {
      const res = NextResponse.json({
        success: true,
        authorized: true,
      });
      res.cookies.set(SURVEY_COOKIE_NAME, getSurveySessionToken(), {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8, // 8 jam
      });
      return res;
    }

    return NextResponse.json(
      {
        success: false,
        error: "Kode akses tidak valid. Silakan hubungi tim internal K3 untuk mendapatkan kode aktif.",
      },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Request tidak valid." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, authorized: false });
  res.cookies.delete(SURVEY_COOKIE_NAME);
  return res;
}

