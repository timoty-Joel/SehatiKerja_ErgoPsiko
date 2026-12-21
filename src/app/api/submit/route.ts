import { NextResponse } from "next/server";
import { isSurveyAuthorizedFor, isValidQuestionnaireType } from "@/lib/adminAuth";
import {
  DIMENSION_COLUMNS,
  SUBDIMENSION_COLUMNS,
  DASS42_QUESTIONS,
  MBTI_SECTIONS,
  VASF_ITEMS,
  calculateCategoryScores,
  calculateSubdimensionScores,
  validateSurveyResponse,
  calculateDass42Scores,
  calculateMbtiScores,
  calculateVasfScores,
} from "@/lib/scoring";
import {
  WORKSHEETS,
  appendWorksheetRow,
  appendLocalJsonFallback,
  loadSurveyConfigServer,
} from "@/lib/sheets";
import type { Biodata, DriverBiodata, QuestionnaireType } from "@/lib/types";

function formatTimestampWIB(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function randomId(prefix: string): string {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const type = body?.type as QuestionnaireType;

    if (!isValidQuestionnaireType(type)) {
      return NextResponse.json({ error: "Tipe kuesioner tidak dikenal." }, { status: 400 });
    }

    if (!(await isSurveyAuthorizedFor(type))) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Sesi akses survei tidak valid atau telah berakhir. Silakan masukkan kode akses kuesioner ini terlebih dahulu.",
        },
        { status: 401 }
      );
    }

    const biodata = (body?.biodata || {}) as Biodata;
    const answers = (body?.answers || {}) as Record<string, string>;

    const timestamp = formatTimestampWIB();

    const baseBio: Record<string, string | number> = {
      Waktu_Pengisian: timestamp,
      Bidang: biodata.bidang || "",
      Nama_Inisial: biodata.nama || "Anonim",
      Jenis_Kelamin: biodata.gender || "",
      Rentang_Usia: biodata.usia || "",
      Masa_Kerja: biodata.masa_kerja || "",
      Jabatan: biodata.jabatan || "",
      Riwayat_Penyakit: biodata.riwayat_penyakit || "Tidak",
      Nama_Penyakit: biodata.riwayat_penyakit === "Ya" ? biodata.nama_penyakit || "-" : "-",
      Berat_Badan: biodata.berat_badan ?? 0,
      Tinggi_Badan: biodata.tinggi_badan ?? 0,
      Status_Pernikahan: biodata.status_perkawinan || "-",
    };

    if (type === "psikososial") {
      const { config } = await loadSurveyConfigServer();
      const idResp = randomId("RSP");
      const { categoryScores, overallAvg } = calculateCategoryScores(answers, config);
      const subScores = calculateSubdimensionScores(answers, config);
      const validity = validateSurveyResponse(answers);

      const record: Record<string, string | number> = {
        ID_Responden: idResp,
        ...baseBio,
        Status_Validitas: validity.isValid ? "Valid" : "Tidak Valid",
        Skor_Validitas: `${validity.correctCount}/${validity.totalTrap}`,
      };

      for (const [cat, col] of Object.entries(DIMENSION_COLUMNS)) {
        record[col] = categoryScores[cat] ?? 0;
      }
      record["Skor_Rata_Rata_Total"] = overallAvg;

      for (const [sub, col] of Object.entries(SUBDIMENSION_COLUMNS)) {
        record[col] = subScores[sub] ?? 0;
      }

      for (const qs of Object.values(config.survey_questions)) {
        for (const q of qs) {
          record[q.id] = answers[q.id] ?? "";
        }
      }

      const gsheetSaved = await appendWorksheetRow(WORKSHEETS.psikososial, record);
      const localSaved = appendLocalJsonFallback("psikososial_submissions.json", record);

      return NextResponse.json({
        success: true,
        id_responden: idResp,
        gsheet_saved: gsheetSaved,
        local_saved: localSaved,
        is_valid: validity.isValid,
        skor_validitas: `${validity.correctCount}/${validity.totalTrap}`,
        overall_score: overallAvg,
      });
    }

    if (type === "dass42") {
      const idResp = randomId("DASS");
      const { subScores, totalScore, severities } = calculateDass42Scores(answers);

      const record: Record<string, string | number> = {
        ID_Responden: idResp,
        ...baseBio,
        Skor_DASS42_Depresi: subScores.Depresi,
        Skor_DASS42_Kecemasan: subScores.Kecemasan,
        Skor_DASS42_Stress: subScores.Stress,
        Total_Skor_DASS42: totalScore,
        Tingkat_Depresi: severities.Depresi,
        Tingkat_Kecemasan: severities.Kecemasan,
        Tingkat_Stress: severities.Stress,
      };

      for (const q of DASS42_QUESTIONS) {
        record[q.id] = answers[q.id] ?? "";
      }

      const gsheetSaved = await appendWorksheetRow(WORKSHEETS.dass42, record);
      const localSaved = appendLocalJsonFallback("dass42_submissions.json", record);

      return NextResponse.json({
        success: true,
        id_responden: idResp,
        gsheet_saved: gsheetSaved,
        local_saved: localSaved,
        sub_scores: subScores,
        total_score: totalScore,
        severities,
      });
    }

    if (type === "mbti") {
      const idResp = randomId("MBTI");
      const { mbtiType, counts, summaryNote } = calculateMbtiScores(answers);

      const record: Record<string, string | number> = {
        ID_Responden: idResp,
        ...baseBio,
        Tipe_MBTI: mbtiType,
        Skor_E: counts.E,
        Skor_I: counts.I,
        Skor_S: counts.S,
        Skor_N: counts.N,
        Skor_T: counts.T,
        Skor_F: counts.F,
        Skor_J: counts.J,
        Skor_P: counts.P,
        Ringkasan_Note_MBTI: summaryNote,
      };

      for (const sec of MBTI_SECTIONS) {
        for (const item of sec.items) {
          record[item.id] = answers[item.id] ?? "";
        }
      }

      const gsheetSaved = await appendWorksheetRow(WORKSHEETS.mbti, record);
      const localSaved = appendLocalJsonFallback("mbti_submissions.json", record);

      return NextResponse.json({
        success: true,
        id_responden: idResp,
        gsheet_saved: gsheetSaved,
        local_saved: localSaved,
        mbti_type: mbtiType,
        counts,
        summary_note: summaryNote,
      });
    }

    if (type === "vasf") {
      const driverBio = (body?.driverBiodata || {}) as DriverBiodata;
      const idResp = randomId("VASF");
      const { fatigueMean, energyMean, fatigueCategory, energyCategory } =
        calculateVasfScores(answers);

      const record: Record<string, string | number> = {
        ID_Responden: idResp,
        Waktu_Pengisian: timestamp,
        Nama_Inisial: driverBio.nama || "Anonim",
        Usia_Tahun: driverBio.usia_tahun ?? 0,
        Tinggi_Badan_cm: driverBio.tinggi_badan ?? 0,
        Berat_Badan_kg: driverBio.berat_badan ?? 0,
        Pendidikan: driverBio.pendidikan || "-",
        Status_Pernikahan: driverBio.status_perkawinan || "-",
        Masa_Kerja_Pengemudi: driverBio.masa_kerja_pengemudi || "-",
        Status_Hubungan_Kerja: driverBio.status_hubungan_kerja || "-",
        Rata_Rata_Fatigue_mm: fatigueMean,
        Kategori_Fatigue: fatigueCategory,
        Rata_Rata_Energy_mm: energyMean,
        Kategori_Energy: energyCategory,
      };

      for (const item of VASF_ITEMS) {
        const val = Number(answers[item.id]);
        record[item.id] = Number.isNaN(val) ? "" : Math.max(0, Math.min(100, Math.round(val)));
      }

      const gsheetSaved = await appendWorksheetRow(WORKSHEETS.vasf, record);
      const localSaved = appendLocalJsonFallback("vasf_submissions.json", record);

      return NextResponse.json({
        success: true,
        id_responden: idResp,
        gsheet_saved: gsheetSaved,
        local_saved: localSaved,
        fatigue_mean: fatigueMean,
        energy_mean: energyMean,
        fatigue_category: fatigueCategory,
        energy_category: energyCategory,
      });
    }

    return NextResponse.json({ error: "Tipe kuesioner tidak dikenal." }, { status: 400 });
  } catch (err) {
    console.error("Submit API error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data survei." }, { status: 500 });
  }
}

