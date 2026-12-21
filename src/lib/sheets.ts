import fs from "fs";
import path from "path";
import { google } from "googleapis";
import * as XLSX from "xlsx";
import type { DataRow, SurveyConfig } from "./types";
import { getDefaultSurveyConfig, mergeWithDefaultConfig } from "./scoring";

export const WORKSHEETS = {
  psikososial: "Data_Responden",
  dass42: "Data_DASS42",
  mbti: "Data_MBTI",
  vasf: "Data_VASF",
  config: "Konfigurasi_Survei",
} as const;

function getGoogleCredentials() {
  const spreadsheetId = (process.env.GOOGLE_SPREADSHEET_ID || "").trim();
  const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "").trim();
  const rawKey = (process.env.GOOGLE_PRIVATE_KEY || "").trim();
  const privateKey = rawKey.replace(/\\n/g, "\n");

  if (!spreadsheetId || !clientEmail || !privateKey || spreadsheetId.includes("ID_SPREADSHEET_ANDA")) {
    return null;
  }
  return { spreadsheetId, clientEmail, privateKey };
}

export function isGoogleSheetsConfigured(): boolean {
  return getGoogleCredentials() !== null;
}

async function getSheetsClient() {
  const creds = getGoogleCredentials();
  if (!creds) return null;

  const auth = new google.auth.JWT({
    email: creds.clientEmail,
    key: creds.privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const sheets = google.sheets({ version: "v4", auth });
  return { sheets, spreadsheetId: creds.spreadsheetId };
}

async function ensureWorksheetExists(
  sheets: ReturnType<typeof google.sheets>,
  spreadsheetId: string,
  title: string
) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  const exists = meta.data.sheets?.some((s) => s.properties?.title === title);
  if (!exists) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [{ addSheet: { properties: { title } } }],
      },
    });
  }
}

export async function readWorksheetRows(worksheetName: string): Promise<DataRow[] | null> {
  const client = await getSheetsClient();
  if (!client) return null;

  try {
    const res = await client.sheets.spreadsheets.values.get({
      spreadsheetId: client.spreadsheetId,
      range: `${worksheetName}!A1:ZZ`,
    });
    const values = res.data.values;
    if (!values || values.length < 2) return [];

    const headers = values[0].map((h) => String(h).trim());
    const rows: DataRow[] = [];
    for (let i = 1; i < values.length; i++) {
      const rowArr = values[i];
      if (!rowArr || rowArr.every((v) => v === "" || v === undefined)) continue;
      const obj: DataRow = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = rowArr[idx] !== undefined ? rowArr[idx] : "";
      });
      rows.push(obj);
    }
    return rows;
  } catch (err) {
    // Worksheet tab belum ada di spreadsheet -> anggap kosong (bukan error)
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("Unable to parse range")) {
      console.warn(
        `GSheets: worksheet "${worksheetName}" belum ada di spreadsheet — dianggap kosong.`
      );
      return [];
    }
    console.error(`GSheets read error (${worksheetName}):`, err);
    return null;
  }
}

export async function appendWorksheetRow(
  worksheetName: string,
  record: Record<string, string | number>
): Promise<boolean> {
  const client = await getSheetsClient();
  if (!client) return false;

  try {
    await ensureWorksheetExists(client.sheets, client.spreadsheetId, worksheetName);

    const existing = await client.sheets.spreadsheets.values.get({
      spreadsheetId: client.spreadsheetId,
      range: `${worksheetName}!1:1`,
    });

    const recordKeys = Object.keys(record);
    let headers: string[] = [];

    if (!existing.data.values || existing.data.values.length === 0 || existing.data.values[0].length === 0) {
      headers = recordKeys;
      await client.sheets.spreadsheets.values.update({
        spreadsheetId: client.spreadsheetId,
        range: `${worksheetName}!A1`,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [headers] },
      });
    } else {
      headers = existing.data.values[0].map((h) => String(h).trim());
      const missingKeys = recordKeys.filter((k) => !headers.includes(k));
      if (missingKeys.length > 0) {
        headers = [...headers, ...missingKeys];
        await client.sheets.spreadsheets.values.update({
          spreadsheetId: client.spreadsheetId,
          range: `${worksheetName}!A1`,
          valueInputOption: "USER_ENTERED",
          requestBody: { values: [headers] },
        });
      }
    }

    const rowValues = headers.map((h) => (record[h] !== undefined && record[h] !== null ? String(record[h]) : ""));
    await client.sheets.spreadsheets.values.append({
      spreadsheetId: client.spreadsheetId,
      range: `${worksheetName}!A1`,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [rowValues] },
    });
    return true;
  } catch (err) {
    console.error(`GSheets append error (${worksheetName}):`, err);
    return false;
  }
}

// =====================================================================
// LOCAL FALLBACK (untuk development lokal tanpa GSheets)
// =====================================================================
function resolveLocalCsvPath(filename: string): string | null {
  const candidates = [
    path.join(process.cwd(), filename),
    path.join(process.cwd(), "..", filename),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

export function readLocalCsvFallback(filename: string): DataRow[] {
  const found = resolveLocalCsvPath(filename);
  if (!found) return [];
  try {
    const wb = XLSX.readFile(found);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    return XLSX.utils.sheet_to_json<DataRow>(sheet, { defval: "" });
  } catch (err) {
    console.error(`Local CSV read error (${filename}):`, err);
    return [];
  }
}

export function appendLocalJsonFallback(filename: string, record: Record<string, string | number>): boolean {
  try {
    const filePath = path.join(process.cwd(), ".local_data", filename);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    let arr: Record<string, string | number>[] = [];
    if (fs.existsSync(filePath)) {
      arr = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    }
    arr.push(record);
    fs.writeFileSync(filePath, JSON.stringify(arr, null, 2), "utf-8");
    return true;
  } catch {
    // On Vercel serverless, filesystem is read-only — ignore gracefully
    return false;
  }
}

// =====================================================================
// SURVEY CONFIG STORAGE (Google Sheets Konfigurasi_Survei + Local JSON)
// =====================================================================
const LOCAL_CONFIG_PATH = path.join(process.cwd(), ".local_data", "survey_config.json");

export async function loadSurveyConfigServer(): Promise<{ config: SurveyConfig; source: string }> {
  const rows = await readWorksheetRows(WORKSHEETS.config);
  if (rows && rows.length > 0 && rows[0].config_json) {
    try {
      const parsed = JSON.parse(String(rows[0].config_json));
      return {
        config: mergeWithDefaultConfig(parsed),
        source: `Google Sheets (${WORKSHEETS.config})`,
      };
    } catch {
      // fall through
    }
  }

  try {
    if (fs.existsSync(LOCAL_CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_CONFIG_PATH, "utf-8"));
      return {
        config: mergeWithDefaultConfig(parsed),
        source: "File Lokal (survey_config.json)",
      };
    }
  } catch {
    // fall through
  }

  return { config: getDefaultSurveyConfig(), source: "Default Bawaan" };
}

export async function saveSurveyConfigServer(config: SurveyConfig): Promise<{
  success: boolean;
  gsheetSaved: boolean;
  localSaved: boolean;
}> {
  let gsheetSaved = false;
  const client = await getSheetsClient();
  if (client) {
    try {
      await ensureWorksheetExists(client.sheets, client.spreadsheetId, WORKSHEETS.config);
      const now = new Date().toISOString();
      await client.sheets.spreadsheets.values.update({
        spreadsheetId: client.spreadsheetId,
        range: `${WORKSHEETS.config}!A1:B2`,
        valueInputOption: "RAW",
        requestBody: {
          values: [
            ["updated_at", "config_json"],
            [now, JSON.stringify(config)],
          ],
        },
      });
      gsheetSaved = true;
    } catch (err) {
      console.error("Error saving config to GSheets:", err);
    }
  }

  let localSaved = false;
  try {
    fs.mkdirSync(path.dirname(LOCAL_CONFIG_PATH), { recursive: true });
    fs.writeFileSync(LOCAL_CONFIG_PATH, JSON.stringify(config, null, 2), "utf-8");
    localSaved = true;
  } catch {
    // Read-only on Vercel
  }

  return { success: gsheetSaved || localSaved, gsheetSaved, localSaved };
}

