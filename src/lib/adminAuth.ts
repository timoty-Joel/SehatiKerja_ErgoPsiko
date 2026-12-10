import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "ergo_admin_session";

export function getAdminCode(): string {
  return (process.env.ADMIN_CODE || "ADMIN2026").trim();
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return store.get(ADMIN_COOKIE_NAME)?.value === "authorized";
}

