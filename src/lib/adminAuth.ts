import crypto from "crypto";
import { cookies } from "next/headers";
import type { QuestionnaireType } from "./types";

export const ADMIN_COOKIE_NAME = "ergo_admin_session";
export const SURVEY_COOKIE_PREFIX = "ergo_survey_session_";

export const ALL_QUESTIONNAIRE_TYPES: QuestionnaireType[] = [
  "psikososial",
  "dass42",
  "mbti",
  "vasf",
];

export function isValidQuestionnaireType(val: unknown): val is QuestionnaireType {
  return typeof val === "string" && ALL_QUESTIONNAIRE_TYPES.includes(val as QuestionnaireType);
}

export function getAdminCode(): string {
  return (process.env.ADMIN_CODE || "ADMIN2026").trim();
}

export function getSurveyAccessCode(type: QuestionnaireType): string {
  switch (type) {
    case "psikososial":
      return (process.env.SURVEY_CODE_PSIKOSOSIAL || "SiapKerja321").trim();
    case "dass42":
      return (process.env.SURVEY_CODE_DASS42 || "JiwaYangSehat").trim();
    case "mbti":
      return (process.env.SURVEY_CODE_MBTI || "Personality123").trim();
    case "vasf":
      return (process.env.SURVEY_CODE_VASF || "K3Pengemudi").trim();
  }
}

export function getSurveyCookieName(type: QuestionnaireType): string {
  return `${SURVEY_COOKIE_PREFIX}${type}`;
}

export function getSurveySessionToken(type: QuestionnaireType): string {
  return crypto
    .createHash("sha256")
    .update(`ergo-survey:${type}:${getSurveyAccessCode(type).toUpperCase()}`)
    .digest("hex");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return store.get(ADMIN_COOKIE_NAME)?.value === "authorized";
}

export async function isSurveyAuthorizedFor(type: QuestionnaireType): Promise<boolean> {
  const store = await cookies();
  if (store.get(ADMIN_COOKIE_NAME)?.value === "authorized") {
    return true;
  }
  return store.get(getSurveyCookieName(type))?.value === getSurveySessionToken(type);
}

export async function getAuthorizedSurveyTypes(): Promise<Record<QuestionnaireType, boolean>> {
  const store = await cookies();
  const isAdmin = store.get(ADMIN_COOKIE_NAME)?.value === "authorized";
  return {
    psikososial:
      isAdmin ||
      store.get(getSurveyCookieName("psikososial"))?.value ===
        getSurveySessionToken("psikososial"),
    dass42:
      isAdmin ||
      store.get(getSurveyCookieName("dass42"))?.value === getSurveySessionToken("dass42"),
    mbti:
      isAdmin ||
      store.get(getSurveyCookieName("mbti"))?.value === getSurveySessionToken("mbti"),
    vasf:
      isAdmin ||
      store.get(getSurveyCookieName("vasf"))?.value === getSurveySessionToken("vasf"),
  };
}
