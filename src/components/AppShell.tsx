"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { DataRow, SurveyConfig } from "@/lib/types";
import { getDefaultSurveyConfig } from "@/lib/scoring";
import SurveyFlow from "./SurveyFlow";
import PsikososialDashboard from "./PsikososialDashboard";
import Dass42Dashboard from "./Dass42Dashboard";
import AdminQuestionEditor from "./AdminQuestionEditor";

type MenuType = "form" | "dashboard" | "editor" | "config";

export default function AppShell() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [gsheetsConfigured, setGsheetsConfigured] = useState(false);
  const [menu, setMenu] = useState<MenuType>("form");
  const [dashType, setDashType] = useState<"psikososial" | "dass42">("psikososial");

  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);

  const [config, setConfig] = useState<SurveyConfig>(() => getDefaultSurveyConfig());
  const [configSource, setConfigSource] = useState("Default Bawaan");

  const [psikoRows, setPsikoRows] = useState<DataRow[]>([]);
  const [psikoSource, setPsikoSource] = useState("-");
  const [dassRows, setDassRows] = useState<DataRow[]>([]);
  const [dassSource, setDassSource] = useState("-");
  const [loadingDash, setLoadingDash] = useState(false);

  const loadConfig = useCallback(async () => {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.config) setConfig(data.config);
        if (data.source) setConfigSource(data.source);
      }
    } catch {
      // keep default
    }
  }, []);

  const loadDashboardData = useCallback(async (type: "psikososial" | "dass42") => {
    setLoadingDash(true);
    try {
      const res = await fetch(`/api/data?type=${type}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (type === "psikososial") {
          setPsikoRows(data.rows || []);
          setPsikoSource(data.source || "-");
        } else {
          setDassRows(data.rows || []);
          setDassSource(data.source || "-");
        }
      }
    } finally {
      setLoadingDash(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        setIsAdmin(Boolean(d.isAdmin));
        setGsheetsConfigured(Boolean(d.gsheetsConfigured));
      })
      .catch(() => {});
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (isAdmin && menu === "dashboard") {
      loadDashboardData(dashType);
    }
  }, [isAdmin, menu, dashType, loadDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: adminCodeInput }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
      setIsAdmin(true);
      setGsheetsConfigured(Boolean(data.gsheetsConfigured));
      setAdminCodeInput("");
      setMenu("dashboard");
    } else {
      setLoginError(data.error || "Kode akses salah.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setIsAdmin(false);
    setMenu("form");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* SIDEBAR */}
      <aside className="w-full lg:w-72 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 p-5 flex flex-col justify-between shrink-0">
        <div>
          <div className="mb-4">
            <h2 className="text-lg font-extrabold text-slate-900">🧠 Psikologi Kerja</h2>
            <p className="text-xs text-slate-500">
              Sistem Pemetaan Faktor Psikososial dan Stress Kerja
            </p>
          </div>
          <hr className="border-slate-200 mb-4" />

          {isAdmin ? (
            <div className="space-y-4">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                👨‍💼 Mode Administrator
              </span>

              <nav className="space-y-1.5">
                {[
                  { id: "dashboard", label: "📊 Dashboard Hasil Survei" },
                  { id: "form", label: "📝 Form Survei" },
                  { id: "editor", label: "🛠️ Kelola Pertanyaan" },
                  { id: "config", label: "⚙️ Konfigurasi Spreadsheet" },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setMenu(item.id as MenuType)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      menu === item.id
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>

              <hr className="border-slate-200" />
              <div className="text-xs">
                <div className="font-bold text-slate-700 mb-1">Status Penyimpanan:</div>
                {gsheetsConfigured ? (
                  <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                    🟢 Google Sheets Aktif
                  </span>
                ) : (
                  <span className="inline-block px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-semibold">
                    🟡 Mode Lokal (Env belum diisi)
                  </span>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="w-full py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                🚪 Logout Admin
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs text-slate-600 space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div className="font-bold text-slate-800">📋 Informasi Pengisian:</div>
                <div>• Jawab setiap butir secara jujur sesuai pengalaman Anda.</div>
                <div>• Identitas diri bersifat <b>rahasia / anonim</b>.</div>
                <div>• Data tersimpan aman di Google Spreadsheet.</div>
              </div>

              <div className="border border-slate-200 rounded-xl p-3">
                <button
                  onClick={() => setShowAdminLogin(!showAdminLogin)}
                  className="w-full text-left text-xs font-bold text-slate-700 flex justify-between items-center"
                >
                  <span>🔐 Akses Admin (Dashboard)</span>
                  <span>{showAdminLogin ? "▲" : "▼"}</span>
                </button>
                {showAdminLogin && (
                  <form onSubmit={handleLogin} className="mt-3 space-y-2">
                    <input
                      type="password"
                      value={adminCodeInput}
                      onChange={(e) => setAdminCodeInput(e.target.value)}
                      placeholder="Kode Akses Admin"
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    {loginError && <div className="text-[11px] text-red-600">❌ {loginError}</div>}
                    <button
                      type="submit"
                      className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                    >
                      Buka Dashboard
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-400">
          Versi 2.0.0 (Next.js + Vercel) | K3 & Psikososial Kerja
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 p-5 lg:p-8 overflow-x-hidden">
        {menu === "form" && (
          <SurveyFlow
            config={config}
            isAdmin={isAdmin}
            onGoToDashboard={(dt) => {
              setDashType(dt);
              setMenu("dashboard");
            }}
          />
        )}

        {menu === "dashboard" && isAdmin && (
          <div className="max-w-7xl mx-auto space-y-4">
            <div className="flex flex-wrap gap-2 bg-white border border-slate-200 p-2 rounded-2xl w-fit">
              <button
                onClick={() => setDashType("psikososial")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  dashType === "psikososial"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                🧠 Dashboard Kuesioner 1: Psikososial
              </button>
              <button
                onClick={() => setDashType("dass42")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  dashType === "dass42"
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                🌿 Dashboard Kuesioner 2: DASS-42
              </button>
            </div>

            {loadingDash ? (
              <div className="p-8 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
                ⏳ Memuat data dari Google Sheets...
              </div>
            ) : dashType === "psikososial" ? (
              <PsikososialDashboard
                rows={psikoRows}
                source={psikoSource}
                config={config}
                onRefresh={() => loadDashboardData("psikososial")}
              />
            ) : (
              <Dass42Dashboard
                rows={dassRows}
                source={dassSource}
                onRefresh={() => loadDashboardData("dass42")}
              />
            )}
          </div>
        )}

        {menu === "editor" && isAdmin && (
          <div className="max-w-6xl mx-auto">
            <AdminQuestionEditor
              config={config}
              configSource={configSource}
              onConfigUpdated={(newCfg, src) => {
                setConfig(newCfg);
                if (src) setConfigSource(src);
              }}
            />
          </div>
        )}

        {menu === "config" && isAdmin && (
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="hero-banner text-white rounded-2xl p-6 shadow-lg">
              <h1 className="text-2xl font-bold mb-1">⚙️ Konfigurasi Google Spreadsheet (Vercel)</h1>
              <p className="text-slate-200 text-xs">
                Status koneksi database Google Sheets dan panduan environment variables untuk deployment Vercel.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3 text-sm">
              <div className="font-bold text-slate-900">📡 Status Koneksi Cloud</div>
              {gsheetsConfigured ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  ✅ Google Sheets Service Account terkonfigurasi dan siap digunakan!
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  ⚠️ Environment variables Google Sheets belum diisi. Tambahkan variabel berikut di Vercel Project Settings → Environment Variables (atau di <code>web/.env.local</code> untuk lokal):
                </div>
              )}
              <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs overflow-x-auto">{`GOOGLE_SPREADSHEET_ID=id_spreadsheet_anda
GOOGLE_SERVICE_ACCOUNT_EMAIL=service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----\\n"
ADMIN_CODE=ADMIN2026`}</pre>
              <div className="text-xs text-slate-600">
                Worksheet yang digunakan otomatis: <code>Data_Responden</code> (Psikososial),{" "}
                <code>Data_DASS42</code> (DASS-42), <code>Data_MBTI</code> (MBTI), dan{" "}
                <code>Konfigurasi_Survei</code> (Admin Editor).
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

