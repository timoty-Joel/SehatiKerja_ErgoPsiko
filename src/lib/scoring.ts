import rawData from "./defaultData.json";
import type {
  SurveyConfig,
  Dass42Question,
  MbtiSection,
  MbtiDimensionNote,
  Polarity,
  VasfItem,
} from "./types";

export const BIDANG_OPTIONS: string[] = rawData.BIDANG_OPTIONS;
export const JABATAN_OPTIONS: string[] = rawData.JABATAN_OPTIONS;
export const DIMENSION_COLUMNS: Record<string, string> = rawData.DIMENSION_COLUMNS;
export const SUBDIMENSIONS_BY_CATEGORY: Record<string, string[]> =
  rawData.SUBDIMENSIONS_BY_CATEGORY;
export const SUBDIMENSION_COLUMNS: Record<string, string> = rawData.SUBDIMENSION_COLUMNS;
export const TRAP_QUESTIONS: Record<string, string> = rawData.TRAP_QUESTIONS;

export const DASS42_OPTIONS: string[] = rawData.DASS42_OPTIONS;
export const DASS42_SCORING_MAP: Record<string, number> = rawData.DASS42_SCORING_MAP;
export const DASS42_SUBSCALE_ITEMS: Record<string, number[]> = rawData.DASS42_SUBSCALE_ITEMS;
export const DASS42_SUBSCALE_COLUMNS: Record<string, string> = rawData.DASS42_SUBSCALE_COLUMNS;
export const DASS42_SEVERITY_ORDER: string[] = rawData.DASS42_SEVERITY_ORDER;
export const DASS42_QUESTIONS: Dass42Question[] = rawData.DASS42_QUESTIONS as Dass42Question[];

export const MBTI_SECTIONS: MbtiSection[] = rawData.MBTI_SECTIONS as unknown as MbtiSection[];
export const MBTI_DIMENSION_NOTES: MbtiDimensionNote[] =
  rawData.MBTI_DIMENSION_NOTES as unknown as MbtiDimensionNote[];

export const BIDANG_COLOR_MAP: Record<string, string> = {
  "Keselamatan Kerja": "#ef4444",
  "Kesehatan Kerja": "#10b981",
  "Ergonomi & Psikologi": "#3b82f6",
  Psikologi: "#3b82f6",
  "Hiegene Industri dan Bahan Berbahaya": "#f59e0b",
  "Tata Usaha": "#8b5cf6",
};

export const SEVERITY_COLOR_MAP: Record<string, string> = {
  Normal: "#10b981",
  Ringan: "#3b82f6",
  Sedang: "#f59e0b",
  Parah: "#ea580c",
  "Sangat parah": "#dc2626",
};

export function getDefaultSurveyConfig(): SurveyConfig {
  return structuredClone({
    scoring_map: rawData.SCORING_MAP as Record<string, Record<string, number>>,
    pilihan_5m: rawData.PILIHAN_5M as string[],
    survey_questions: rawData.SURVEY_QUESTIONS,
    category_metadata: rawData.CATEGORY_METADATA,
    subdimension_labels: rawData.SUBDIMENSION_LABELS,
    subdimension_polarity: rawData.SUBDIMENSION_POLARITY as Record<string, Polarity>,
  });
}

export function mergeWithDefaultConfig(partial?: Partial<SurveyConfig> | null): SurveyConfig {
  const base = getDefaultSurveyConfig();
  if (!partial || typeof partial !== "object") return base;

  if (partial.scoring_map && Object.keys(partial.scoring_map).length > 0) {
    base.scoring_map = { ...base.scoring_map, ...partial.scoring_map };
  }
  if (Array.isArray(partial.pilihan_5m) && partial.pilihan_5m.length > 0) {
    base.pilihan_5m = partial.pilihan_5m;
  }
  if (partial.survey_questions && Object.keys(partial.survey_questions).length > 0) {
    base.survey_questions = partial.survey_questions;
  }
  if (partial.category_metadata) {
    for (const [k, v] of Object.entries(partial.category_metadata)) {
      base.category_metadata[k] = { ...(base.category_metadata[k] || { label: k, short: k, icon: "📁", desc: "" }), ...v };
    }
  }
  if (partial.subdimension_labels) {
    for (const [k, v] of Object.entries(partial.subdimension_labels)) {
      base.subdimension_labels[k] = { ...(base.subdimension_labels[k] || { en: k, id: k }), ...v };
    }
  }
  if (partial.subdimension_polarity) {
    for (const [k, v] of Object.entries(partial.subdimension_polarity)) {
      if (v === "Favorable" || v === "Unfavorable") {
        base.subdimension_polarity[k] = v;
      }
    }
  }
  return base;
}

export function getQuestionOptions(code: string, config: SurveyConfig): string[] {
  const clean = String(code).replace("†", "").trim();
  if (clean in config.scoring_map) {
    return Object.keys(config.scoring_map[clean]);
  }
  if (clean === "5M") return config.pilihan_5m;
  if (clean === "8") return Array.from({ length: 11 }, (_, i) => String(i));
  return [];
}

export function calculateScore(
  code: string,
  answer: string | number | null | undefined,
  config: SurveyConfig
): number | null {
  if (answer === null || answer === undefined) return null;
  const clean = String(code).replace("†", "").trim();
  const ansStr = String(answer).trim();

  if (clean in config.scoring_map) {
    const map = config.scoring_map[clean];
    if (ansStr in map) return map[ansStr];
    const norm = ansStr.toLowerCase().replace(/–/g, "-").replace(/-/g, " ");
    for (const [k, v] of Object.entries(map)) {
      if (k.toLowerCase().replace(/–/g, "-").replace(/-/g, " ") === norm) {
        return v;
      }
    }
    if (clean === "4") {
      const legacy4: Record<string, number> = {
        "setiap hari": 100,
        "setiap minggu": 75,
        "setiap bulan": 50,
        "beberapa kali": 25,
        "tidak ada sama sekali": 0,
        "tidak sama sekali": 0,
      };
      if (norm in legacy4) return legacy4[norm];
    }
  } else if (clean === "8") {
    const val = Number(ansStr);
    if (!Number.isNaN(val)) return Math.min(Math.max(val * 10, 0), 100);
  }
  return null;
}

export function isTrapAnswerCorrect(qid: string, answer: string | undefined): boolean {
  if (!answer) return false;
  const ansStr = String(answer).trim().toLowerCase();
  const expected = (TRAP_QUESTIONS[qid] || "").trim().toLowerCase();
  if (ansStr === expected) return true;
  if (qid === "SE4" && (ansStr.includes("tingkat yang cukup besar") || ansStr.includes("tingkat cukup besar"))) {
    return true;
  }
  return false;
}

export function validateSurveyResponse(answers: Record<string, string>) {
  const trapKeys = Object.keys(TRAP_QUESTIONS);
  let correct = 0;
  const failed: string[] = [];
  for (const qid of trapKeys) {
    if (isTrapAnswerCorrect(qid, answers[qid])) {
      correct += 1;
    } else {
      failed.push(qid);
    }
  }
  return {
    isValid: correct === trapKeys.length,
    correctCount: correct,
    totalTrap: trapKeys.length,
    failedTraps: failed,
  };
}

export function calculateCategoryScores(
  answers: Record<string, string>,
  config: SurveyConfig
) {
  const categoryScores: Record<string, number> = {};
  const allScores: number[] = [];

  for (const [cat, questions] of Object.entries(config.survey_questions)) {
    const catScores: number[] = [];
    for (const q of questions) {
      if (q.code === "5M" || q.code.startsWith("R") || q.id in TRAP_QUESTIONS) continue;
      const sc = calculateScore(q.code, answers[q.id], config);
      if (sc !== null) {
        catScores.push(sc);
        allScores.push(sc);
      }
    }
    categoryScores[cat] =
      catScores.length > 0
        ? Math.round((catScores.reduce((a, b) => a + b, 0) / catScores.length) * 10) / 10
        : 0;
  }

  const overallAvg =
    allScores.length > 0
      ? Math.round((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10) / 10
      : 0;

  return { categoryScores, overallAvg };
}

export function calculateSubdimensionScores(
  answers: Record<string, string>,
  config: SurveyConfig
) {
  const subScores: Record<string, number> = {};

  for (const [cat, questions] of Object.entries(config.survey_questions)) {
    const subMap: Record<string, typeof questions> = {};
    for (const q of questions) {
      const s = q.sub || cat;
      if (!subMap[s]) subMap[s] = [];
      subMap[s].push(q);
    }
    for (const [sub, qlist] of Object.entries(subMap)) {
      const scores: number[] = [];
      for (const q of qlist) {
        if (q.code === "5M" || q.code.startsWith("R") || q.id in TRAP_QUESTIONS) continue;
        const sc = calculateScore(q.code, answers[q.id], config);
        if (sc !== null) scores.push(sc);
      }
      subScores[sub] =
        scores.length > 0
          ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
          : 0;
    }
  }
  return subScores;
}

export function getScoreLevel(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(Number(score))) return "-";
  const val = Number(score);
  if (val <= 33.33) return "Rendah";
  if (val <= 66.66) return "Sedang";
  return "Tinggi";
}

export function getSubdimensionStatus(
  subName: string,
  score: number | null | undefined,
  config: SurveyConfig
): { level: string; statusText: string; color: string; polarity: Polarity } {
  const polarity: Polarity = config.subdimension_polarity[subName] || "Favorable";
  if (score === null || score === undefined) {
    return { level: "-", statusText: "⚪ Belum Ada Data", color: "#94a3b8", polarity };
  }
  const level = getScoreLevel(score);
  if (polarity === "Favorable") {
    if (level === "Tinggi") return { level, statusText: "🟢 Baik (Risiko Rendah)", color: "#10b981", polarity };
    if (level === "Sedang") return { level, statusText: "🟡 Sedang (Risiko Sedang)", color: "#f59e0b", polarity };
    return { level, statusText: "🔴 Kurang (Risiko Tinggi)", color: "#ef4444", polarity };
  } else {
    if (level === "Rendah") return { level, statusText: "🟢 Baik (Risiko Rendah)", color: "#10b981", polarity };
    if (level === "Sedang") return { level, statusText: "🟡 Sedang (Risiko Sedang)", color: "#f59e0b", polarity };
    return { level, statusText: "🔴 Bahaya (Risiko Tinggi)", color: "#ef4444", polarity };
  }
}

export function getSubdimensionDisplayName(subKey: string, config: SurveyConfig): string {
  const lbl = config.subdimension_labels[subKey];
  if (!lbl) return subKey;
  const en = (lbl.en || "").trim();
  const id = (lbl.id || "").trim();
  if (en && id && en.toLowerCase() !== id.toLowerCase()) return `${en} / ${id}`;
  return en || id || subKey;
}

// =====================================================================
// DASS-42 SCORING
// =====================================================================
export function calculateDass42ItemScore(answer: string | number | null | undefined): number | null {
  if (answer === null || answer === undefined) return null;
  const s = String(answer).trim();
  if (s in DASS42_SCORING_MAP) return DASS42_SCORING_MAP[s];
  if (s.length > 0 && ["0", "1", "2", "3"].includes(s[0])) return Number(s[0]);
  const n = Number(s);
  if (!Number.isNaN(n) && n >= 0 && n <= 3) return Math.round(n);
  return null;
}

export function getDass42Severity(subscale: string, score: number | null | undefined): string {
  if (score === null || score === undefined) return "Normal";
  const val = Number(score);
  const sub = subscale.toLowerCase();
  if (sub.includes("depresi")) {
    if (val <= 9) return "Normal";
    if (val <= 13) return "Ringan";
    if (val <= 20) return "Sedang";
    if (val <= 27) return "Parah";
    return "Sangat parah";
  }
  if (sub.includes("cemas")) {
    if (val <= 7) return "Normal";
    if (val <= 9) return "Ringan";
    if (val <= 14) return "Sedang";
    if (val <= 19) return "Parah";
    return "Sangat parah";
  }
  if (sub.includes("stress") || sub.includes("stres")) {
    if (val <= 14) return "Normal";
    if (val <= 18) return "Ringan";
    if (val <= 25) return "Sedang";
    if (val <= 33) return "Parah";
    return "Sangat parah";
  }
  return "Normal";
}

export function calculateDass42Scores(answers: Record<string, string>) {
  const subScores: Record<string, number> = {};
  const severities: Record<string, string> = {};
  let totalScore = 0;

  for (const [subName, itemNos] of Object.entries(DASS42_SUBSCALE_ITEMS)) {
    let sum = 0;
    for (const no of itemNos) {
      const sc = calculateDass42ItemScore(answers[`DASS_${no}`]);
      if (sc !== null) sum += sc;
    }
    subScores[subName] = sum;
    severities[subName] = getDass42Severity(subName, sum);
    totalScore += sum;
  }
  return { subScores, totalScore, severities };
}

// =====================================================================
// MBTI SCORING
// =====================================================================
export function calculateMbtiScores(answers: Record<string, string>) {
  const counts: Record<string, number> = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
  const letters: string[] = [];
  const selectedNotes: string[] = [];

  for (const sec of MBTI_SECTIONS) {
    for (const item of sec.items) {
      const ans = answers[item.id];
      if (ans === sec.left_code || ans === item.left_text) {
        counts[sec.left_code] += 1;
      } else if (ans === sec.right_code || ans === item.right_text) {
        counts[sec.right_code] += 1;
      }
    }
    const winner = counts[sec.left_code] >= counts[sec.right_code] ? sec.left_code : sec.right_code;
    letters.push(winner);
    const desc = winner === sec.left_code ? sec.left_desc : sec.right_desc;
    selectedNotes.push(`${sec.dimension_title} -> ${desc}`);
  }

  return {
    mbtiType: letters.join(""),
    counts,
    summaryNote: selectedNotes.join(" | "),
  };
}

// =====================================================================
// VAS-F (VISUAL ANALOGUE SCALE – FATIGUE) — SKRINING KELELAHAN PENGEMUDI
// =====================================================================
export const VASF_ITEMS: VasfItem[] = [
  {
    id: "VASF_1",
    no: 1,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all tired",
    left_id: "Tidak sama sekali lelah",
    right_en: "Extremely tired",
    right_id: "Sangat lelah",
  },
  {
    id: "VASF_2",
    no: 2,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all sleepy",
    left_id: "Tidak sama sekali mengantuk",
    right_en: "Extremely sleepy",
    right_id: "Sangat mengantuk",
  },
  {
    id: "VASF_3",
    no: 3,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all drowsy",
    left_id: "Tidak sama sekali mengantuk berat",
    right_en: "Extremely drowsy",
    right_id: "Sangat mengantuk berat",
  },
  {
    id: "VASF_4",
    no: 4,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all fatigued",
    left_id: "Tidak sama sekali kehabisan tenaga",
    right_en: "Extremely fatigued",
    right_id: "Sangat kehabisan tenaga",
  },
  {
    id: "VASF_5",
    no: 5,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all worn out",
    left_id: "Tidak sama sekali letih",
    right_en: "Extremely worn out",
    right_id: "Sangat letih",
  },
  {
    id: "VASF_6",
    no: 6,
    type: "Energy",
    polarity: "Favorable",
    left_en: "Not at all energetic",
    left_id: "Tidak sama sekali berenergi",
    right_en: "Extremely energetic",
    right_id: "Sangat berenergi",
  },
  {
    id: "VASF_7",
    no: 7,
    type: "Energy",
    polarity: "Favorable",
    left_en: "Not at all active",
    left_id: "Tidak sama sekali aktif",
    right_en: "Extremely active",
    right_id: "Sangat aktif",
  },
  {
    id: "VASF_8",
    no: 8,
    type: "Energy",
    polarity: "Favorable",
    left_en: "Not at all vigorous",
    left_id: "Tidak sama sekali bertenaga",
    right_en: "Extremely vigorous",
    right_id: "Sangat bertenaga",
  },
  {
    id: "VASF_9",
    no: 9,
    type: "Energy",
    polarity: "Favorable",
    left_en: "Not at all efficient",
    left_id: "Sama sekali tidak efisien",
    right_en: "Extremely efficient",
    right_id: "Sangat efisien",
  },
  {
    id: "VASF_10",
    no: 10,
    type: "Energy",
    polarity: "Favorable",
    left_en: "Not at all lively",
    left_id: "Tidak sama sekali bersemangat",
    right_en: "Extremely lively",
    right_id: "Sangat bersemangat",
  },
  {
    id: "VASF_11",
    no: 11,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all bushed",
    left_id: "Tidak sama sekali merasa terbebani",
    right_en: "Totally bushed",
    right_id: "Benar-benar merasa terbebani",
  },
  {
    id: "VASF_12",
    no: 12,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Not at all exhausted",
    left_id: "Tidak sama sekali kelelahan",
    right_en: "Totally exhausted",
    right_id: "Benar-benar kelelahan",
  },
  {
    id: "VASF_13",
    no: 13,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Keeping my eyes open is no effort at all",
    left_id: "Mempertahankan mata tetap terbuka sama sekali tidak membutuhkan usaha sama sekali",
    right_en: "Keeping my eyes open is a tremendous chore",
    right_id: "Mempertahankan mata tetap terbuka membutuhkan usaha yang sangat besar",
  },
  {
    id: "VASF_14",
    no: 14,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Moving my body is no effort at all",
    left_id: "Menggerakkan tubuh sama sekali tidak membutuhkan usaha sama sekali",
    right_en: "Moving my body is a tremendous chore",
    right_id: "Menggerakkan tubuh membutuhkan usaha yang sangat besar",
  },
  {
    id: "VASF_15",
    no: 15,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Concentrating is no effort at all",
    left_id: "Berkonsentrasi tidak membutuhkan usaha sama sekali",
    right_en: "Concentrating is a tremendous chore",
    right_id: "Berkonsentrasi membutuhkan usaha yang sangat besar",
  },
  {
    id: "VASF_16",
    no: 16,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "Carrying on a conversation is no effort at all",
    left_id: "Melanjutkan percakapan tidak membutuhkan usaha sama sekali",
    right_en: "Carrying on a conversation is a tremendous chore",
    right_id: "Melanjutkan percakapan membutuhkan usaha yang sangat besar",
  },
  {
    id: "VASF_17",
    no: 17,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "I have absolutely no desire to close my eyes",
    left_id: "Saya sama sekali tidak ingin memejamkan mata",
    right_en: "I have a tremendous desire to close my eyes",
    right_id: "Saya sangat ingin memejamkan mata",
  },
  {
    id: "VASF_18",
    no: 18,
    type: "Fatigue",
    polarity: "Unfavorable",
    left_en: "I have absolutely no desire to lie down",
    left_id: "Saya sama sekali tidak ingin berbaring",
    right_en: "I have a tremendous desire to lie down",
    right_id: "Saya sangat ingin berbaring",
  },
];

export function calculateVasfScores(answers: Record<string, string | number>) {
  const fatigueVals: number[] = [];
  const energyVals: number[] = [];

  for (const item of VASF_ITEMS) {
    const raw = answers[item.id];
    const num = Number(raw);
    if (raw === undefined || raw === "" || Number.isNaN(num)) continue;
    const clamped = Math.max(0, Math.min(100, Math.round(num)));
    if (item.type === "Fatigue") {
      fatigueVals.push(clamped);
    } else {
      energyVals.push(clamped);
    }
  }

  const fatigueMean =
    fatigueVals.length > 0
      ? Math.round((fatigueVals.reduce((a, b) => a + b, 0) / fatigueVals.length) * 10) / 10
      : 0;
  const energyMean =
    energyVals.length > 0
      ? Math.round((energyVals.reduce((a, b) => a + b, 0) / energyVals.length) * 10) / 10
      : 0;

  const fatigueCategory =
    fatigueMean < 35 ? "Rendah" : fatigueMean < 65 ? "Sedang" : "Tinggi";
  const energyCategory =
    energyMean >= 65 ? "Tinggi" : energyMean >= 35 ? "Sedang" : "Rendah";

  return {
    fatigueMean,
    energyMean,
    fatigueCategory,
    energyCategory,
  };
}

