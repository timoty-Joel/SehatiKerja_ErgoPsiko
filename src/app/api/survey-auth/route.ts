import { NextResponse } from "next/server";
import {
  ALL_QUESTIONNAIRE_TYPES,
  getAuthorizedSurveyTypes,
  getSurveyAccessCode,
  getSurveyCookieName,
  getSurveySessionToken,
  isValidQuestionnaireType,
} from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  const authorizedMap = await getAuthorizedSurveyTypes();
  return NextResponse.json({ authorizedMap });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const type = body?.type;
    const code = String(body?.code || "").trim();

    if (!isValidQuestionnaireType(type)) {
      return NextResponse.json(
        { success: false, error: "Tipe kuesioner tidak valid." },
        { status: 400 }
      );
    }

    const expected = getSurveyAccessCode(type);
    if (code && code.toUpperCase() === expected.toUpperCase()) {
      const currentMap = await getAuthorizedSurveyTypes();
      const updatedMap = { ...currentMap, [type]: true };
      const res = NextResponse.json({
        success: true,
        type,
        authorizedMap: updatedMap,
      });
      res.cookies.set(getSurveyCookieName(type), getSurveySessionToken(type), {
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
        error:
          "Kode akses tidak valid untuk kuesioner ini. Silakan hubungi tim internal K3 untuk mendapatkan kode aktif.",
      },
      { status: 401 }
    );
  } catch {
    return NextResponse.json({ success: false, error: "Request tidak valid." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({
    success: true,
    authorizedMap: {
      psikososial: false,
      dass42: false,
      mbti: false,
      vasf: false,
    },
  });
  for (const t of ALL_QUESTIONNAIRE_TYPES) {
    res.cookies.delete(getSurveyCookieName(t));
  }
  return res;
}
