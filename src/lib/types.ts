export interface SurveyQuestion {
  id: string;
  text: string;
  code: string;
  sub: string;
  sub_note?: string;
}

export interface CategoryMeta {
  label: string;
  short: string;
  icon: string;
  desc: string;
}

export interface SubdimensionLabel {
  en: string;
  id: string;
}

export type Polarity = "Favorable" | "Unfavorable";

export interface SurveyConfig {
  scoring_map: Record<string, Record<string, number>>;
  pilihan_5m: string[];
  survey_questions: Record<string, SurveyQuestion[]>;
  category_metadata: Record<string, CategoryMeta>;
  subdimension_labels: Record<string, SubdimensionLabel>;
  subdimension_polarity: Record<string, Polarity>;
}

export interface Dass42Question {
  id: string;
  no: number;
  subscale: "Depresi" | "Kecemasan" | "Stress";
  text: string;
}

export interface MbtiItem {
  id: string;
  no: number;
  left_text: string;
  right_text: string;
}

export interface MbtiSection {
  key: string;
  title: string;
  left_label: string;
  right_label: string;
  left_code: "E" | "S" | "T" | "J";
  right_code: "I" | "N" | "F" | "P";
  dimension_title: string;
  left_desc: string;
  right_desc: string;
  items: MbtiItem[];
}

export interface MbtiDimensionNote {
  pair: [string, string];
  title: string;
  [key: string]: string | [string, string];
}

export interface Biodata {
  bidang: string;
  nama: string;
  gender: string;
  usia: string;
  masa_kerja: string;
  jabatan: string;
  riwayat_penyakit: string;
  nama_penyakit: string;
  berat_badan: number | null;
  tinggi_badan: number | null;
  status_perkawinan: string;
}

export type QuestionnaireType = "psikososial" | "dass42" | "mbti";

export type DataRow = Record<string, string | number | undefined>;

