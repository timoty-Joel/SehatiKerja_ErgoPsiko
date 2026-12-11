"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  LogIn,
  LogOut,
  Menu,
  X,
  Lock,
  Info,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  Instagram,
  Clock,
} from "lucide-react";
import type { DataRow, SurveyConfig } from "@/lib/types";
import { getDefaultSurveyConfig } from "@/lib/scoring";
import SurveyFlow from "./SurveyFlow";
import PsikososialDashboard from "./PsikososialDashboard";
import Dass42Dashboard from "./Dass42Dashboard";
import AdminQuestionEditor from "./AdminQuestionEditor";

type MenuType = "form" | "info" | "dashboard" | "editor" | "config";

function K3LogoIcon({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 11-tooth K3 gear ring */}
      <g fill="#15803D">
        {Array.from({ length: 11 }).map((_, idx) => {
          const angle = (idx * 360) / 11;
          return (
            <rect
              key={idx}
              x="18.2"
              y="2.2"
              width="3.6"
              height="5.2"
              rx="1.2"
              transform={`rotate(${angle} 20 20)`}
            />
          );
        })}
      </g>
      <circle cx="20" cy="20" r="12.5" stroke="#15803D" strokeWidth="3.2" fill="#FFFFFF" />
      {/* K3 Cross */}
      <rect x="17.6" y="12.2" width="4.8" height="15.6" rx="1" fill="#15803D" />
      <rect x="12.2" y="17.6" width="15.6" height="4.8" rx="1" fill="#15803D" />
    </svg>
  );
}

export default function AppShell() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [gsheetsConfigured, setGsheetsConfigured] = useState(false);
  const [menu, setMenu] = useState<MenuType>("form");
  const [dashType, setDashType] = useState<"psikososial" | "dass42">("psikososial");

  const [adminCodeInput, setAdminCodeInput] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
      setShowAdminLogin(false);
      setMobileMenuOpen(false);
      setMenu("dashboard");
    } else {
      setLoginError(data.error || "Kode akses salah.");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setIsAdmin(false);
    setMobileMenuOpen(false);
    setMenu("form");
  };

  const navItems: { id: MenuType; label: string }[] = isAdmin
    ? [
        { id: "form", label: "Beranda Survei" },
        { id: "dashboard", label: "Dashboard Hasil" },
        { id: "editor", label: "Kelola Pertanyaan" },
        { id: "config", label: "Konfigurasi" },
      ]
    : [
        { id: "form", label: "Beranda Survei" },
        { id: "info", label: "Informasi Pengisian" },
      ];

  const handleSelectMenu = (id: MenuType) => {
    setMenu(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* TOP UTILITY BAR */}
      <div className="bg-[#0B1F3A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="font-medium tracking-wide truncate">
              Kementerian Ketenagakerjaan RI · Dit. Pengujian Promosi &amp; Pengendalian K3
            </span>
          </div>
          <div className="hidden sm:block text-slate-200/90 font-medium shrink-0 ml-4">
            Bagian dari Ekosistem SIAPkerja
          </div>
        </div>
      </div>

      {/* MAIN HEADER NAVBAR */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[70px] flex items-center justify-between gap-4">
          {/* Left: Brand + Desktop Navigation */}
          <div className="flex items-center gap-6 lg:gap-9 min-w-0">
            <button
              type="button"
              onClick={() => handleSelectMenu("form")}
              className="flex items-center gap-2.5 text-left shrink-0 group focus:outline-none"
            >
              <K3LogoIcon className="w-9 h-9 shrink-0 transition-transform group-hover:scale-105" />
              <div className="leading-tight">
                <div className="text-[19px] tracking-tight text-slate-900">
                  <span className="font-extrabold">K3</span>
                  <span className="font-medium text-slate-600">hub</span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium -mt-0.5">
                  oleh Kemnaker
                </div>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-1.5" aria-label="Navigasi Utama">
              {navItems.map((item) => {
                const active = menu === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectMenu(item.id)}
                    className={`px-4 py-2 rounded-full text-sm transition-colors ${
                      active
                        ? "bg-emerald-100/80 text-emerald-800 font-semibold"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Status + CTA Button + Mobile Hamburger */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isAdmin && (
              <span
                className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                  gsheetsConfigured
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-700 border-amber-200"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    gsheetsConfigured ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {gsheetsConfigured ? "Sheets Aktif" : "Mode Lokal"}
              </span>
            )}

            {isAdmin ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Admin</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginError(null);
                  setShowAdminLogin(true);
                }}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk Admin</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              aria-label="Buka menu navigasi"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* MOBILE NAV DROPDOWN */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5 shadow-sm">
            {navItems.map((item) => {
              const active = menu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectMenu(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-full text-sm transition-colors ${
                    active
                      ? "bg-emerald-100/80 text-emerald-800 font-semibold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-medium"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {isAdmin && (
              <div className="pt-2 mt-2 border-t border-slate-100 px-2 text-xs text-slate-500">
                Status Penyimpanan:{" "}
                <span className={gsheetsConfigured ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>
                  {gsheetsConfigured ? "Google Sheets Aktif" : "Mode Lokal (Env belum diisi)"}
                </span>
              </div>
            )}
          </div>
        )}
      </header>

      {/* ADMIN LOGIN MODAL */}
      {showAdminLogin && !isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
          onClick={() => setShowAdminLogin(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Akses Administrator</h3>
                  <p className="text-xs text-slate-500">
                    Masukkan kode akses untuk membuka dashboard survei.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminLogin(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Akses Admin
                </label>
                <input
                  type="password"
                  value={adminCodeInput}
                  onChange={(e) => setAdminCodeInput(e.target.value)}
                  placeholder="Masukkan kode akses..."
                  autoFocus
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                />
              </div>
              {loginError && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {loginError}
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdminLogin(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  Masuk Dashboard
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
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

        {menu === "info" && !isAdmin && (
          <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-800 text-xs font-semibold">
              <Info className="w-3.5 h-3.5" />
              <span>Panduan Responden · Psikologi Kerja K3</span>
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Informasi Pengisian Survei
              </h1>
              <p className="text-sm text-slate-600 mt-1.5">
                Sistem Pemetaan Faktor Psikososial, Skrining Kesehatan Mental (DASS-42), dan MBTI —
                Direktorat Pengujian, Promosi, dan Pengendalian K3.
              </p>
            </div>
            <div className="space-y-3 pt-2">
              {[
                "Jawab setiap butir pertanyaan secara jujur sesuai kondisi dan pengalaman kerja Anda saat ini.",
                "Identitas diri responden dijaga kerahasiaannya dan hanya digunakan untuk keperluan pemetaan serta peningkatan K3.",
                "Data jawaban tersimpan secara aman dan terintegrasi langsung ke sistem penyimpanan Google Spreadsheet.",
              ].map((text, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-700"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{text}</span>
                </div>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setMenu("form")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors"
              >
                Mulai Isi Survei
              </button>
            </div>
          </div>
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

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10">
            {/* Column 1: Brand & Address */}
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <K3LogoIcon className="w-9 h-9 shrink-0" />
                <div className="leading-tight">
                  <div className="text-[19px] tracking-tight text-slate-900">
                    <span className="font-extrabold">K3</span>
                    <span className="font-medium text-slate-600">hub</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium -mt-0.5">
                    oleh Kemnaker
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
                Direktorat Pengujian Promosi dan Pengendalian Keselamatan dan Kesehatan Kerja —
                Ditjen Binwasnaker &amp; K3, Kementerian Ketenagakerjaan Republik Indonesia.
              </p>

              <div className="flex items-start gap-2 text-sm text-slate-500">
                <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Jl. Jend. Gatot Subroto Kav. 51, Jakarta Selatan 12950</span>
              </div>
            </div>

            {/* Column 2: Layanan K3Hub */}
            <div>
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 mb-4">
                LAYANAN K3HUB
              </h3>
              <ul className="space-y-3 text-sm text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu("form")}
                    className="hover:text-emerald-700 transition-colors text-left"
                  >
                    Katalog Dokumen &amp; Regulasi K3
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu("form")}
                    className="hover:text-emerald-700 transition-colors text-left"
                  >
                    Ruang Redaksi &amp; Lesson Learned
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => handleSelectMenu(isAdmin ? "form" : "info")}
                    className="hover:text-emerald-700 transition-colors text-left"
                  >
                    Tentang &amp; Struktur Organisasi
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      if (isAdmin) {
                        handleSelectMenu("dashboard");
                      } else {
                        setLoginError(null);
                        setShowAdminLogin(true);
                      }
                    }}
                    className="hover:text-emerald-700 transition-colors text-left"
                  >
                    Portal Internal Pegawai
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Pusat Bantuan & Kontak */}
            <div>
              <h3 className="text-xs font-bold tracking-wider uppercase text-slate-900 mb-4">
                PUSAT BANTUAN &amp; KONTAK
              </h3>
              <ul className="space-y-3 text-sm text-slate-600">
                <li className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                  <a href="tel:1500630" className="hover:text-emerald-700 transition-colors">
                    Call Center Kemnaker:{" "}
                    <span className="font-semibold text-slate-900">1500 630</span>
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
                  <a
                    href="mailto:k3hub@kemnaker.go.id"
                    className="hover:text-emerald-700 transition-colors"
                  >
                    k3hub@kemnaker.go.id
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Instagram className="w-4 h-4 text-emerald-700 shrink-0" />
                  <a
                    href="https://instagram.com/binapengujiank3"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-700 transition-colors"
                  >
                    Instagram:{" "}
                    <span className="font-semibold text-slate-900">@binapengujiank3</span>
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Senin – Jumat, 08.00 – 16.00 WIB</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright Row */}
          <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              &copy; 2026 Kementerian Ketenagakerjaan Republik Indonesia. Hak Cipta Dilindungi.
            </div>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => handleSelectMenu(isAdmin ? "form" : "info")}
                className="hover:text-slate-800 transition-colors"
              >
                Kebijakan Privasi
              </button>
              <button
                type="button"
                onClick={() => handleSelectMenu(isAdmin ? "form" : "info")}
                className="hover:text-slate-800 transition-colors"
              >
                Syarat &amp; Ketentuan
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isAdmin) {
                    handleSelectMenu("config");
                  } else {
                    setLoginError(null);
                    setShowAdminLogin(true);
                  }
                }}
                className="hover:text-slate-800 transition-colors"
              >
                Keamanan SSO
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

