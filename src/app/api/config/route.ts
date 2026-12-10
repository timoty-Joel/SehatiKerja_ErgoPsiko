import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { loadSurveyConfigServer, saveSurveyConfigServer } from "@/lib/sheets";
import { getDefaultSurveyConfig, mergeWithDefaultConfig } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export async function GET() {
  const { config, source } = await loadSurveyConfigServer();
  return NextResponse.json({ config, source });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const merged = mergeWithDefaultConfig(body?.config);
    const res = await saveSurveyConfigServer(merged);
    return NextResponse.json({ ...res, config: merged });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 400 });
  }
}

export async function DELETE() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const defaultCfg = getDefaultSurveyConfig();
  const res = await saveSurveyConfigServer(defaultCfg);
  return NextResponse.json({ ...res, config: defaultCfg });
}

