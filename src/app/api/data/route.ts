import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  WORKSHEETS,
  readWorksheetRows,
  readLocalCsvFallback,
} from "@/lib/sheets";
import {
  DIMENSION_COLUMNS,
  SUBDIMENSION_COLUMNS,
  DASS42_SUBSCALE_COLUMNS,
  getDass42Severity,
  validateSurveyResponse,
  TRAP_QUESTIONS,
} from "@/lib/scoring";
import type { DataRow } from "@/lib/types";

export const dynamic = "force-dynamic";

function normalizePsikososialRows(rows: DataRow[]): DataRow[] {
  const numCols = [
    ...Object.values(DIMENSION_COLUMNS),
    "Skor_Rata_Rata_Total",
    ...Object.values(SUBDIMENSION_COLUMNS),
  ];
  const trapKeys = Object.keys(TRAP_QUESTIONS);

  return rows.map((row) => {
    const out: DataRow = { ...row };
    for (const c of numCols) {
      if (out[c] !== undefined && out[c] !== "") {
        const n = Number(out[c]);
        out[c] = Number.isNaN(n) ? 0 : n;
      }
    }
    if (!out.Status_Validitas) {
      const hasTraps = trapKeys.some((k) => out[k] !== undefined && out[k] !== "");
      if (hasTraps) {
        const trapAns: Record<string, string> = {};
        for (const k of trapKeys) trapAns[k] = String(out[k] || "");
        const v = validateSurveyResponse(trapAns);
        out.Status_Validitas = v.isValid ? "Valid" : "Tidak Valid";
        out.Skor_Validitas = `${v.correctCount}/${v.totalTrap}`;
      } else {
        out.Status_Validitas = "Valid";
        out.Skor_Validitas = `${trapKeys.length}/${trapKeys.length}`;
      }
    }
    return out;
  });
}

function normalizeDass42Rows(rows: DataRow[]): DataRow[] {
  return rows.map((row) => {
    const out: DataRow = { ...row };
    for (const [subName, col] of Object.entries(DASS42_SUBSCALE_COLUMNS)) {
      const n = Number(out[col]);
      out[col] = Number.isNaN(n) ? 0 : n;
      if (!out[`Tingkat_${subName}`]) {
        out[`Tingkat_${subName}`] = getDass42Severity(subName, out[col] as number);
      }
    }
    const tot = Number(out.Total_Skor_DASS42);
    out.Total_Skor_DASS42 = Number.isNaN(tot)
      ? Number(out.Skor_DASS42_Depresi || 0) +
        Number(out.Skor_DASS42_Kecemasan || 0) +
        Number(out.Skor_DASS42_Stress || 0)
      : tot;
    return out;
  });
}

export async function GET(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "psikososial";

  if (type === "dass42") {
    const gsRows = await readWorksheetRows(WORKSHEETS.dass42);
    if (gsRows !== null) {
      return NextResponse.json({
        rows: normalizeDass42Rows(gsRows),
        source: `Google Sheets (${WORKSHEETS.dass42})`,
      });
    }
    const localRows = readLocalCsvFallback("data_dass42.csv");
    return NextResponse.json({
      rows: normalizeDass42Rows(localRows),
      source: "File Lokal Fallback (data_dass42.csv)",
    });
  }

  const gsRows = await readWorksheetRows(WORKSHEETS.psikososial);
  if (gsRows !== null) {
    return NextResponse.json({
      rows: normalizePsikososialRows(gsRows),
      source: `Google Sheets (${WORKSHEETS.psikososial})`,
    });
  }
  const localRows = readLocalCsvFallback("data_survei.csv");
  return NextResponse.json({
    rows: normalizePsikososialRows(localRows),
    source: "File Lokal Fallback (data_survei.csv)",
  });
}

