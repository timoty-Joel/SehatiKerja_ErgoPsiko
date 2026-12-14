import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "ergo_admin_session";
export const SURVEY_COOKIE_NAME = "ergo_survey_session";

export function getAdminCode(): string {
  return (process.env.ADMIN_CODE || "ADMIN2026").trim();
}

export function getSurveyAccessCode(): string {
  return (process.env.SURVEY_ACCESS_CODE || "K3INTERNAL2026").trim();
}

export function getSurveySessionToken(): string {
  return crypto
    .createHash("sha256")
    .update(`ergo-survey:${getSurveyAccessCode().toUpperCase()}`)
    .digest("hex");
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return store.get(ADMIN_COOKIE_NAME)?.value === "authorized";
}

export async function isSurveyAuthorized(): Promise<boolean> {
  const store = await cookies();
  if (store.get(ADMIN_COOKIE_NAME)?.value === "authorized") {
    return true;
  }
  return store.get(SURVEY_COOKIE_NAME)?.value === getSurveySessionToken();
}

