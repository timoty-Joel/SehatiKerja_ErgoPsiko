"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  FolderOpen,
  ArrowLeft,
  ArrowRight,
  Brain,
  HeartPulse,
  Puzzle,
  BarChart3,
  Clock,
  CheckSquare,
  KeyRound,
  ShieldCheck,
  X,
  Gauge,
  QrCode,
  Download,
  Copy,
  Check,
} from "lucide-react";
import type { Biodata, DriverBiodata, QuestionnaireType, SurveyConfig } from "@/lib/types";
import {
  BIDANG_OPTIONS,
  JABATAN_OPTIONS,
  DASS42_OPTIONS,
  DASS42_QUESTIONS,
  MBTI_SECTIONS,
  MBTI_DIMENSION_NOTES,
  VASF_ITEMS,
  SUBDIMENSION_COLUMNS,
  getQuestionOptions,
  getSubdimensionDisplayName,
} from "@/lib/scoring";

interface Props {
  config: SurveyConfig;
  isAdmin: boolean;
  authorizedMap: Record<QuestionnaireType, boolean>;
  initialQuestionnaire?: QuestionnaireType | null;
  onInitialQuestionnaireHandled?: () => void;
  onSurveyAuthorized: (type: QuestionnaireType) => void;
  onGoToDashboard: (dashType: "psikososial" | "dass42") => void;
  onBackToHome?: () => void;
}

const QUESTIONNAIRE_LABELS: Record<QuestionnaireType, string> = {
  psikososial: "Survei Faktor Psikososial",
  dass42: "Kuesioner DASS-42",
  mbti: "Kuesioner MBTI",
  vasf: "Skrining Kondisi Kelelahan Pengemudi (VAS-F)",
};

const INITIAL_BIODATA: Biodata = {
  bidang: "",
  nama: "",
  gender: "",
  usia: "",
  masa_kerja: "",
  jabatan: "",
  riwayat_penyakit: "",
  nama_penyakit: "-",
  berat_badan: null,
  tinggi_badan: null,
  status_perkawinan: "",
};

const USIA_OPTIONS = ["< 25 tahun", "25 - 34 tahun", "35 - 44 tahun", "45 - 54 tahun", "≥ 55 tahun"];
const MASA_KERJA_OPTIONS = ["< 1 tahun", "1 - 3 tahun", "4 - 10 tahun", "> 10 tahun"];
const STATUS_KAWIN_OPTIONS = ["Sudah menikah", "Belum menikah", "Cerai mati", "Cerai hidup"];

const INITIAL_DRIVER_BIODATA: DriverBiodata = {
  nama: "",
  usia_tahun: null,
  tinggi_badan: null,
  berat_badan: null,
  pendidikan: "",
  status_perkawinan: "",
  masa_kerja_pengemudi: "",
  status_hubungan_kerja: "",
};

const DRIVER_PENDIDIKAN_OPTIONS = [
  "Tidak lulus SD/Sederajat",
  "SMP / Sederajat",
  "SMA / Sederajat",
  "D1",
  "D2",
  "D3",
  "D4",
  "S1",
  "S2",
  "S3",
];
const DRIVER_STATUS_KAWIN_OPTIONS = [
  "Belum menikah",
  "Sudah menikah",
  "Bercerai Hidup",
  "Bercerai Mati",
];
const DRIVER_MASA_KERJA_OPTIONS = ["< 2 tahun", "2 – 5 tahun", "5 – 10 tahun", "> 10 tahun"];
const DRIVER_HUBUNGAN_KERJA_OPTIONS = [
  "Tetap (PKWTT)",
  "Kontrak (PKWT)",
  "Harian/Lepas/Borongan",
  "Outsourcing",
  "Kemitraan",
];

interface SubmissionResult {
  id_responden: string;
  gsheet_saved?: boolean;
  mbti_type?: string;
  counts?: Record<string, number>;
  fatigue_mean?: number;
  energy_mean?: number;
  fatigue_category?: string;
  energy_category?: string;
}

export default function SurveyFlow({
  config,
  isAdmin,
  authorizedMap,
  initialQuestionnaire,
  onInitialQuestionnaireHandled,
  onSurveyAuthorized,
  onGoToDashboard,
  onBackToHome,
}: Props) {
  const [selectedQ, setSelectedQ] = useState<QuestionnaireType | null>(null);
  const [pendingQ, setPendingQ] = useState<QuestionnaireType | null>(null);
  const [accessCodeInput, setAccessCodeInput] = useState("");
  const [accessError, setAccessError] = useState<string | null>(null);
  const [verifyingCode, setVerifyingCode] = useState(false);

  const [showVasfQr, setShowVasfQr] = useState(false);
  const [vasfQrUrl, setVasfQrUrl] = useState("");
  const [vasfQrDataUrl, setVasfQrDataUrl] = useState("");
  const [copiedQrLink, setCopiedQrLink] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [consent1, setConsent1] = useState(false);
  const [consent2, setConsent2] = useState(false);
  const [declinedMsg, setDeclinedMsg] = useState(false);
  const [step, setStep] = useState(0);

  const [biodata, setBiodata] = useState<Biodata>(INITIAL_BIODATA);
  const [driverBiodata, setDriverBiodata] = useState<DriverBiodata>(INITIAL_DRIVER_BIODATA);
  const [answersPsiko, setAnswersPsiko] = useState<Record<string, string>>({});
  const [answersDass, setAnswersDass] = useState<Record<string, string>>({});
  const [answersMbti, setAnswersMbti] = useState<Record<string, string>>({});
  const [answersVasf, setAnswersVasf] = useState<Record<string, number>>({});

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);

  const categoriesList = Object.keys(config.survey_questions);

  const resetAll = () => {
    setSelectedQ(null);
    setConsentGiven(false);
    setConsent1(false);
    setConsent2(false);
    setDeclinedMsg(false);
    setStep(0);
    setAnswersPsiko({});
    setAnswersDass({});
    setAnswersMbti({});
    setAnswersVasf({});
    setDriverBiodata(INITIAL_DRIVER_BIODATA);
    setErrorMsg(null);
    setResult(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  const startQuestionnaire = (type: QuestionnaireType) => {
    setSelectedQ(type);
    setConsentGiven(false);
    setStep(0);
    scrollToTop();
  };

  const isUnlocked = (type: QuestionnaireType) =>
    type === "vasf" || isAdmin || Boolean(authorizedMap[type]);

  useEffect(() => {
    if (initialQuestionnaire === "vasf") {
      setSelectedQ("vasf");
      setConsentGiven(false);
      setStep(0);
      onInitialQuestionnaireHandled?.();
    }
  }, [initialQuestionnaire, onInitialQuestionnaireHandled]);

  const handleOpenVasfQr = async () => {
    if (typeof window === "undefined") return;
    const targetUrl = `${window.location.origin}/?q=vasf`;
    setVasfQrUrl(targetUrl);
    setCopiedQrLink(false);
    try {
      const dataUrl = await QRCode.toDataURL(targetUrl, {
        width: 640,
        margin: 2,
        color: {
          dark: "#0B1F3A",
          light: "#FFFFFF",
        },
      });
      setVasfQrDataUrl(dataUrl);
    } catch {
      setVasfQrDataUrl("");
    }
    setShowVasfQr(true);
  };

  const handleCopyVasfLink = async () => {
    if (!vasfQrUrl) return;
    try {
      await navigator.clipboard.writeText(vasfQrUrl);
      setCopiedQrLink(true);
      setTimeout(() => setCopiedQrLink(false), 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const handleRequestStart = (type: QuestionnaireType) => {
    if (isUnlocked(type)) {
      startQuestionnaire(type);
      return;
    }
    setAccessError(null);
    setAccessCodeInput("");
    setPendingQ(type);
  };

  const handleVerifyAccessCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingQ) return;
    setAccessError(null);
    setVerifyingCode(true);
    try {
      const res = await fetch("/api/survey-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: pendingQ, code: accessCodeInput }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const targetQ = pendingQ;
        setPendingQ(null);
        setAccessCodeInput("");
        onSurveyAuthorized(targetQ);
        startQuestionnaire(targetQ);
      } else {
        setAccessError(data.error || "Kode akses tidak valid.");
      }
    } catch {
      setAccessError("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setVerifyingCode(false);
    }
  };

  const validateBiodata = (): string[] => {
    const errs: string[] = [];
    if (!biodata.bidang) errs.push("Asal Bidang Kerja wajib dipilih.");
    if (!biodata.nama.trim()) errs.push("Nama Lengkap / Inisial wajib diisi.");
    if (!biodata.gender) errs.push("Jenis Kelamin wajib dipilih.");
    if (!biodata.riwayat_penyakit) errs.push("Pertanyaan riwayat penyakit wajib dijawab.");
    else if (
      biodata.riwayat_penyakit === "Ya" &&
      (!biodata.nama_penyakit.trim() || biodata.nama_penyakit.trim() === "-")
    ) {
      errs.push("Mohon sebutkan riwayat penyakit Anda.");
    }
    if (biodata.berat_badan === null || Number.isNaN(biodata.berat_badan))
      errs.push("Berat Badan (kg) wajib diisi.");
    if (biodata.tinggi_badan === null || Number.isNaN(biodata.tinggi_badan))
      errs.push("Tinggi Badan (cm) wajib diisi.");
    if (!biodata.usia) errs.push("Rentang Usia wajib dipilih.");
    if (!biodata.masa_kerja) errs.push("Masa Kerja wajib dipilih.");
    if (!biodata.jabatan) errs.push("Posisi / Jabatan wajib dipilih.");
    if (!biodata.status_perkawinan) errs.push("Status Pernikahan wajib dipilih.");
    return errs;
  };

  const validateDriverBiodata = (): string[] => {
    const errs: string[] = [];
    if (!driverBiodata.nama.trim()) errs.push("Nama Inisial wajib diisi.");
    if (driverBiodata.usia_tahun === null || Number.isNaN(driverBiodata.usia_tahun))
      errs.push("Usia (Tahun) wajib diisi.");
    if (driverBiodata.tinggi_badan === null || Number.isNaN(driverBiodata.tinggi_badan))
      errs.push("Tinggi Badan (Cm) wajib diisi.");
    if (driverBiodata.berat_badan === null || Number.isNaN(driverBiodata.berat_badan))
      errs.push("Berat Badan (Kg) wajib diisi.");
    if (!driverBiodata.pendidikan) errs.push("Pendidikan wajib dipilih.");
    if (!driverBiodata.status_perkawinan) errs.push("Status pernikahan wajib dipilih.");
    if (!driverBiodata.masa_kerja_pengemudi)
      errs.push("Lama bekerja sebagai pengemudi/supir wajib dipilih.");
    if (!driverBiodata.status_hubungan_kerja)
      errs.push("Status hubungan kerja saat ini wajib dipilih.");
    return errs;
  };

  const handleSubmit = async (type: QuestionnaireType) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const payloadAnswers =
        type === "psikososial"
          ? answersPsiko
          : type === "dass42"
            ? answersDass
            : type === "mbti"
              ? answersMbti
              : answersVasf;
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          biodata,
          driverBiodata,
          answers: payloadAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Gagal menyimpan jawaban. Silakan coba lagi.");
      } else {
        setResult(data);
        setStep(type === "psikososial" ? 10 : 3);
        scrollToTop();
      }
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan saat mengirim jawaban.");
    } finally {
      setSubmitting(false);
    }
  };

  const bannerClass =
    selectedQ === "dass42"
      ? "hero-banner-dass"
      : selectedQ === "mbti"
        ? "hero-banner-mbti"
        : "hero-banner";

  const bannerTitle =
    selectedQ === "dass42"
      ? "🌿 Formulir Skrining Kesehatan Mental (DASS-42)"
      : selectedQ === "mbti"
        ? "🧩 Kuesioner MBTI (Myers-Briggs Type Indicator)"
        : selectedQ === "vasf"
          ? "🚛 Skrining Kondisi Kelelahan Pengemudi (VAS-F)"
          : "📋 Formulir Pengukuran Faktor Psikososial";

  const bannerDesc =
    selectedQ === "dass42"
      ? "Kuesioner Depression Anxiety Stress Scales (DASS-42) untuk memperoleh gambaran awal kondisi kesehatan mental pegawai melalui pengukuran gejala depresi, kecemasan, dan stres."
      : selectedQ === "mbti"
        ? "Pemetaan preferensi kepribadian berdasarkan 4 dimensi (E/I, S/N, T/F, J/P) untuk mengenali gaya komunikasi, pengambilan keputusan, dan pola kerja Anda."
        : selectedQ === "vasf"
          ? "Visual Analogue Scale – Fatigue (VAS-F) untuk skrining kondisi kelelahan (Fatigue) dan energi (Energy) pengemudi menggunakan skala slider 0–100 mm dalam mendukung K3."
          : "Kuesioner untuk mengidentifikasi dan memetakan kondisi faktor psikososial di lingkungan kerja sebagai bahan evaluasi dan upaya peningkatan kualitas lingkungan kerja.";

  return (
    <div className={selectedQ === null ? "w-full" : "max-w-5xl mx-auto"}>
      {/* HERO BANNER (ditampilkan saat kuesioner dipilih) */}
      {selectedQ !== null && (
        <div className={`${bannerClass} text-white rounded-2xl p-7 mb-6 shadow-lg`}>
          <h1 className="text-2xl font-bold mb-2">{bannerTitle}</h1>
          <p className="text-slate-200 text-sm leading-relaxed">{bannerDesc}</p>
        </div>
      )}

      {/* 1. HALAMAN PILIHAN 3 CARD KUESIONER (KATALOG ALAT UKUR) */}
      {selectedQ === null && (
        <div className="flex flex-col gap-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <FolderOpen className="w-6 h-6 text-[#0B1F3A]" />
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Katalog Asesmen Psikologi &amp; Psikososial K3
                </h1>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-sm text-slate-600">
                  Pilih salah satu instrumen di bawah ini untuk memulai pengisian kuesioner.
                </p>
                {isAdmin ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Akses Admin Aktif
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#0B1F3A]/10 text-[#0B1F3A]">
                    <KeyRound className="w-3.5 h-3.5" />
                    Memerlukan Kode Akses Per Kuesioner
                  </span>
                )}
              </div>
            </div>

            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Card 1: Psikososial */}
            <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#1D4ED8]/40 transition flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <header className="flex flex-col items-start gap-2.5">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-blue-50 text-[#1D4ED8]">
                    Kuesioner 1
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Brain className="w-5 h-5 text-[#1D4ED8] shrink-0" />
                    <span>Survei Faktor Psikososial</span>
                  </h2>
                </header>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Pemetaan kondisi psikososial di lingkungan kerja meliputi <b>8 Dimensi Utama</b>{" "}
                  dan <b>{Object.keys(SUBDIMENSION_COLUMNS).length} Sub-Dimensi</b> (tuntutan kerja,
                  organisasi kerja, kepemimpinan, dukungan sosial, modal sosial, konflik, kesehatan,
                  dan kepribadian).
                </p>
                <ul className="flex flex-col gap-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span>
                      Skala Penilaian: <strong className="text-slate-900">0 – 100</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span>
                      Estimasi Waktu: <strong className="text-slate-900">10 – 15 menit</strong>
                    </span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleRequestStart("psikososial")}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold text-sm transition-colors"
              >
                <span>Mulai Kuesioner Psikososial</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            {/* Card 2: DASS-42 */}
            <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-indigo-400/50 transition flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <header className="flex flex-col items-start gap-2.5">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-indigo-50 text-indigo-700">
                    Kuesioner 2
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <HeartPulse className="w-5 h-5 text-indigo-600 shrink-0" />
                    <span>Kuesioner DASS-42</span>
                  </h2>
                </header>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <b>Depression Anxiety Stress Scales (DASS-42)</b> terdiri dari <b>42 pernyataan</b>{" "}
                  untuk skrining gejala emosional (Depresi, Kecemasan, dan Stres), bukan penetapan
                  diagnosis klinis.
                </p>
                <ul className="flex flex-col gap-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      Skala Penilaian:{" "}
                      <strong className="text-slate-900">0 – 3 (0–42/subskala)</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>
                      Estimasi Waktu: <strong className="text-slate-900">5 – 10 menit</strong>
                    </span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleRequestStart("dass42")}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors"
              >
                <span>Mulai Kuesioner DASS-42</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            {/* Card 3: MBTI */}
            <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-[#0B1F3A]/40 transition flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <header className="flex flex-col items-start gap-2.5">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-[#0B1F3A]/10 text-[#0B1F3A]">
                    Kuesioner 3
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Puzzle className="w-5 h-5 text-[#0B1F3A] shrink-0" />
                    <span>Kuesioner MBTI</span>
                  </h2>
                </header>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <b>Myers-Briggs Type Indicator (MBTI)</b> terdiri dari <b>20 pasang pernyataan</b>{" "}
                  (A–B, C–D, E–F, G–H) untuk mengenali kecenderungan tipe kepribadian kerja Anda
                  (E/I, S/N, T/F, J/P).
                </p>
                <ul className="flex flex-col gap-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span>
                      Format: <strong className="text-slate-900">20 Pasang (4 Dimensi)</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#0B1F3A] shrink-0" />
                    <span>
                      Estimasi Waktu: <strong className="text-slate-900">3 – 5 menit</strong>
                    </span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleRequestStart("mbti")}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white font-semibold text-sm transition-colors"
              >
                <span>Mulai Kuesioner MBTI</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </article>

            {/* Card 4: Skrining Kondisi Kelelahan Pengemudi (VAS-F) */}
            <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-amber-500/50 transition flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-4">
                <header className="flex flex-col items-start gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-amber-50 text-amber-800">
                      Kuesioner 4
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3" />
                      Akses Terbuka (Tanpa Kode)
                    </span>
                  </div>
                  <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>Skrining Kondisi Kelelahan Pengemudi</span>
                  </h2>
                </header>
                <p className="text-sm text-slate-600 leading-relaxed">
                  <b>Visual Analogue Scale – Fatigue (VAS-F)</b> terdiri dari <b>18 butir</b> (13
                  butir <b>Fatigue / Unfavorable</b> dan 5 butir <b>Energy / Favorable</b>) untuk
                  skrining kondisi kelelahan dan energi pengemudi dalam mendukung K3.
                </p>
                <ul className="flex flex-col gap-2 pt-3 border-t border-slate-200 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Skala Penilaian: <strong className="text-slate-900">Slider 0 – 100 mm</strong>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Estimasi Waktu: <strong className="text-slate-900">3 – 5 menit</strong>
                    </span>
                  </li>
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRequestStart("vasf")}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm transition-colors"
                >
                  <span>Mulai Skrining Pengemudi</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleOpenVasfQr}
                  title="Tampilkan & Unduh QR Code"
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm transition-colors shrink-0"
                >
                  <QrCode className="w-4 h-4 text-[#0B1F3A]" />
                  <span>QR Code</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* MODAL QR CODE SKRINING PENGEMUDI (VAS-F) */}
      {showVasfQr && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vasf-qr-modal-title"
          onClick={() => setShowVasfQr(false)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0B1F3A]/10 text-[#0B1F3A] flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="vasf-qr-modal-title" className="text-base font-extrabold text-slate-900">
                    QR Skrining Pengemudi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pindai untuk langsung mengisi VAS-F (tanpa kata sandi).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVasfQr(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                aria-label="Tutup QR Code"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl p-4">
              {vasfQrDataUrl ? (
                <img
                  src={vasfQrDataUrl}
                  alt="QR Code Skrining Kondisi Kelelahan Pengemudi"
                  className="w-56 h-56 rounded-xl bg-white p-2 border border-slate-200 shadow-sm"
                />
              ) : (
                <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-400">
                  Membuat QR Code...
                </div>
              )}
              <div className="mt-3 text-[11px] font-mono text-slate-600 break-all text-center px-2">
                {vasfQrUrl}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyVasfLink}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                {copiedQrLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Tersalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Link</span>
                  </>
                )}
              </button>
              {vasfQrDataUrl && (
                <a
                  href={vasfQrDataUrl}
                  download="QR_Skrining_Kelelahan_Pengemudi.png"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh PNG</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL VERIFIKASI KODE AKSES RESPONDEN INTERNAL K3 */}
      {pendingQ !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1F3A]/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="survey-code-modal-title"
          onClick={() => setPendingQ(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0B1F3A]/10 text-[#0B1F3A] flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="survey-code-modal-title" className="text-base font-extrabold text-slate-900">
                    Verifikasi Kode Akses Kuesioner
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Masukkan kode akses khusus untuk{" "}
                    <b className="text-slate-800">{QUESTIONNAIRE_LABELS[pendingQ]}</b>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingQ(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                aria-label="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleVerifyAccessCode} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kode Akses Responden
                </label>
                <input
                  type="password"
                  value={accessCodeInput}
                  onChange={(e) => setAccessCodeInput(e.target.value)}
                  placeholder="Masukkan kode akses internal..."
                  autoFocus
                  required
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]"
                />
              </div>

              {accessError && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {accessError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingQ(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={verifyingCode}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <span>{verifyingCode ? "Memverifikasi..." : "Verifikasi & Lanjutkan"}</span>
                  {!verifyingCode && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. INFORMED CONSENT */}
      {selectedQ !== null && !consentGiven && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">
            📑 Lembar Persetujuan Responden (Informed Consent)
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Mohon membaca penjelasan dan ketentuan survei berikut sebelum memulai pengisian.
          </p>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
            {selectedQ === "psikososial" && (
              <>
                <p className="font-semibold text-slate-900">Yth. Bapak/Ibu Pegawai,</p>
                <p>
                  Kegiatan ini bertujuan untuk memperoleh gambaran mengenai kondisi faktor
                  psikososial di lingkungan kerja Direktorat Pengujian, Promosi, dan Pengendalian
                  Keselamatan dan Kesehatan Kerja. Hasil pengukuran akan digunakan sebagai bahan
                  evaluasi dan pemetaan untuk mendukung terciptanya lingkungan kerja yang lebih
                  sehat dan suportif.
                </p>
                <p>
                  Seluruh jawaban dan informasi yang diberikan akan dijaga kerahasiaannya serta
                  hanya digunakan untuk kepentingan kegiatan ini. Hasil akan disajikan secara
                  agregat (kelompok), bukan untuk mengidentifikasi atau menilai kondisi individu,
                  kinerja, maupun status kepegawaian.
                </p>
                <p>
                  Partisipasi Bapak/Ibu bersifat sukarela. Bapak/Ibu berhak untuk tidak melanjutkan
                  atau menghentikan pengisian kapan saja tanpa konsekuensi apa pun.
                </p>
              </>
            )}

            {selectedQ === "dass42" && (
              <>
                <p className="font-semibold text-slate-900">Yth. Bapak/Ibu Pegawai,</p>
                <p>
                  Kegiatan ini merupakan bagian dari upaya peningkatan dan deteksi dini kesehatan
                  psikologis dan mental di lingkungan unit kerja. Hasil screening akan digunakan
                  secara agregat untuk melihat kondisi umum pegawai, bukan untuk menilai kinerja
                  individu maupun menetapkan diagnosis klinis.
                </p>
                <p>
                  Data yang Anda berikan bersifat rahasia dan anonim. Partisipasi Anda bersifat
                  sukarela dan Anda dapat menghentikan pengisian kapan saja tanpa konsekuensi apa
                  pun.
                </p>
              </>
            )}

            {selectedQ === "mbti" && (
              <>
                <p className="font-semibold text-slate-900">Yth. Bapak/Ibu Pegawai,</p>
                <p>
                  Kuesioner MBTI ini bertujuan membantu Anda mengenali kecenderungan tipe
                  kepribadian berdasarkan empat dimensi utama (Extraversion/Introversion,
                  Sensing/Intuition, Thinking/Feeling, dan Judging/Perceiving). Tidak ada pilihan
                  jawaban yang benar atau salah.
                </p>
                <p>
                  Data yang Anda berikan bersifat rahasia dan tidak digunakan untuk penilaian
                  kinerja individu. Partisipasi Anda bersifat sukarela.
                </p>
              </>
            )}

            {selectedQ === "vasf" && (
              <>
                <p className="font-semibold text-slate-900">
                  Visual Analogue Scale – Fatigue (VAS-F)
                </p>
                <p>
                  Melalui pengisian instrumen skrining ini, saya menyatakan bersedia berpartisipasi
                  secara sadar, sukarela, dan tanpa paksaan dari pihak mana pun. Saya memahami
                  bahwa informasi dan data yang saya berikan akan dijaga kerahasiaannya, tidak
                  memengaruhi penilaian kinerja saya, serta hanya digunakan untuk kepentingan
                  skrining dan evaluasi kondisi kelelahan dan energi pengemudi dalam mendukung
                  keselamatan dan kesehatan kerja (K3).
                </p>
              </>
            )}

            <hr className="border-slate-200" />
            <div className="space-y-2.5">
              <p className="font-bold text-slate-900">Pernyataan Persetujuan:</p>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent1}
                  onChange={(e) => setConsent1(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>Saya telah membaca dan memahami penjelasan di atas.</span>
              </label>
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent2}
                  onChange={(e) => setConsent2(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  Saya bersedia berpartisipasi secara sukarela dalam pengisian kuesioner ini.
                </span>
              </label>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              ⚠️ {errorMsg}
            </div>
          )}
          {declinedMsg && (
            <div className="mt-4 p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm">
              Anda memilih untuk tidak melanjutkan. Terima kasih atas waktu dan perhatian Anda.
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <button
              onClick={() => {
                setSelectedQ(null);
                setErrorMsg(null);
                setDeclinedMsg(false);
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm"
            >
              ⬅️ Pilih Kuesioner
            </button>
            <button
              onClick={() => {
                if (consent1 && consent2) {
                  setErrorMsg(null);
                  setConsentGiven(true);
                  setStep(0);
                  scrollToTop();
                } else {
                  setErrorMsg("Mohon centang kedua kotak persetujuan di atas untuk melanjutkan.");
                }
              }}
              className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
            >
              Saya Setuju & Lanjutkan ke Data Diri ➡️
            </button>
            <button
              onClick={() => setDeclinedMsg(true)}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-sm"
            >
              Tidak Bersedia
            </button>
          </div>
        </div>
      )}

      {/* 3. STEP 0: BIODATA (PSIKOSOSIAL, DASS-42, MBTI) */}
      {selectedQ !== null && selectedQ !== "vasf" && consentGiven && step === 0 && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            👤 {selectedQ === "psikososial" ? "Langkah 1 dari 10" : "Langkah 1 dari 3"}: Pengisian
            Data Diri & Asal Bidang
          </h2>
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs mb-5">
            ℹ️ <b>Seluruh kolom bertanda bintang (*) wajib diisi.</b> Untuk identitas nama, Anda
            dapat menggunakan nama lengkap, inisial, atau nama samaran jika ingin menjaga
            kerahasiaan.
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Column */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Asal Bidang Kerja *
                </label>
                <select
                  value={biodata.bidang}
                  onChange={(e) => setBiodata({ ...biodata, bidang: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Pilih Asal Bidang Kerja --</option>
                  {BIDANG_OPTIONS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap / Inisial *
                </label>
                <input
                  type="text"
                  value={biodata.nama}
                  onChange={(e) => setBiodata({ ...biodata, nama: e.target.value })}
                  placeholder="Contoh: Responden A / JD"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Jenis Kelamin *
                </label>
                <div className="flex gap-5">
                  {["Laki-laki", "Perempuan"].map((g) => (
                    <label key={g} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        checked={biodata.gender === g}
                        onChange={() => setBiodata({ ...biodata, gender: g })}
                      />
                      {g}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Apakah Anda mempunyai riwayat penyakit? *
                </label>
                <div className="flex gap-5">
                  {["Tidak", "Ya"].map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        name="riwayat"
                        checked={biodata.riwayat_penyakit === opt}
                        onChange={() =>
                          setBiodata({
                            ...biodata,
                            riwayat_penyakit: opt,
                            nama_penyakit: opt === "Tidak" ? "-" : biodata.nama_penyakit === "-" ? "" : biodata.nama_penyakit,
                          })
                        }
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              </div>

              {biodata.riwayat_penyakit === "Ya" && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Sebutkan riwayat penyakit Anda *
                  </label>
                  <input
                    type="text"
                    value={biodata.nama_penyakit === "-" ? "" : biodata.nama_penyakit}
                    onChange={(e) => setBiodata({ ...biodata, nama_penyakit: e.target.value })}
                    placeholder="Contoh: Asma, Hipertensi, Asam Lambung"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Berat Badan (kg) *
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={200}
                    value={biodata.berat_badan ?? ""}
                    onChange={(e) =>
                      setBiodata({
                        ...biodata,
                        berat_badan: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Contoh: 60"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tinggi Badan (cm) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={220}
                    value={biodata.tinggi_badan ?? ""}
                    onChange={(e) =>
                      setBiodata({
                        ...biodata,
                        tinggi_badan: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="Contoh: 165"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Rentang Usia *
                </label>
                <select
                  value={biodata.usia}
                  onChange={(e) => setBiodata({ ...biodata, usia: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Pilih Rentang Usia --</option>
                  {USIA_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Masa Kerja *
                </label>
                <select
                  value={biodata.masa_kerja}
                  onChange={(e) => setBiodata({ ...biodata, masa_kerja: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Pilih Masa Kerja --</option>
                  {MASA_KERJA_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Posisi / Jabatan *
                </label>
                <select
                  value={biodata.jabatan}
                  onChange={(e) => setBiodata({ ...biodata, jabatan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Pilih Posisi / Jabatan --</option>
                  {JABATAN_OPTIONS.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Status Pernikahan *
                </label>
                <select
                  value={biodata.status_perkawinan}
                  onChange={(e) => setBiodata({ ...biodata, status_perkawinan: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">-- Pilih Status Pernikahan --</option>
                  {STATUS_KAWIN_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs whitespace-pre-line">
              {errorMsg}
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => {
                setConsentGiven(false);
                setErrorMsg(null);
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm"
            >
              ⬅️ Lembar Persetujuan
            </button>
            <button
              onClick={() => {
                const errs = validateBiodata();
                if (errs.length > 0) {
                  setErrorMsg("⚠️ Mohon lengkapi kolom berikut:\n• " + errs.join("\n• "));
                } else {
                  setErrorMsg(null);
                  setStep(1);
                  scrollToTop();
                }
              }}
              className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
            >
              Mulai Mengisi Kuesioner ➡️
            </button>
          </div>
        </div>
      )}

      {/* 4A. KUESIONER 1: PSIKOSOSIAL (STEP 1..8) */}
      {selectedQ === "psikososial" && consentGiven && step >= 1 && step <= categoriesList.length && (() => {
        const catKey = categoriesList[step - 1];
        const meta = config.category_metadata[catKey] || { label: catKey, short: catKey, icon: "📝", desc: "" };
        const questions = config.survey_questions[catKey] || [];
        const progressVal = Math.round((step / (categoriesList.length + 1)) * 100);
        const answeredCount = questions.filter((q) => (answersPsiko[q.id] || "").trim() !== "").length;
        let lastSub = "";

        return (
          <div>
            <div className="mb-4">
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                <span>
                  Langkah {step + 1} dari {categoriesList.length + 2}: {meta.label}
                </span>
                <span>{progressVal}% Selesai</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all"
                  style={{ width: `${progressVal}%` }}
                />
              </div>
            </div>

            <h2 className="text-xl font-bold text-slate-900 mb-1">
              {meta.icon} Bagian {step}: {meta.label}
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              {meta.desc} (Total: {questions.length} butir • <b>{answeredCount} dari {questions.length}</b> telah dijawab)
            </p>

            <div className="space-y-4">
              {questions.map((q, idx) => {
                const subDisplay = getSubdimensionDisplayName(q.sub, config);
                const showSubHeader = q.sub && q.sub !== lastSub;
                if (showSubHeader) lastSub = q.sub;

                // 5M auto-skip if preceding question answered 'Tidak sama sekali'
                let is5mSkipped = false;
                if (q.code === "5M" && idx > 0) {
                  const prevQ = questions[idx - 1];
                  const prevAns = answersPsiko[prevQ.id];
                  if (prevAns === "Tidak sama sekali" || prevAns === "Tidak ada sama sekali") {
                    is5mSkipped = true;
                  }
                }

                const curVal = is5mSkipped ? "Tidak Ada" : answersPsiko[q.id] || "";
                const isAnswered = is5mSkipped || curVal.trim() !== "";
                const options = getQuestionOptions(q.code, config);

                return (
                  <React.Fragment key={q.id}>
                    {showSubHeader && (
                      <div className="bg-gradient-to-r from-teal-50 to-sky-50 border-l-4 border-sky-600 px-4 py-3 rounded-lg mt-5">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-sky-700">
                          📌 Sub-Dimensi
                        </div>
                        <div className="text-sm font-bold text-slate-900">{subDisplay}</div>
                        {q.sub_note && (
                          <div className="text-xs italic text-slate-600 mt-0.5">{q.sub_note}</div>
                        )}
                      </div>
                    )}

                    <div
                      className={`rounded-xl p-4 border transition ${isAnswered
                        ? "bg-blue-50/70 border-blue-300 border-l-4 border-l-blue-600"
                        : "bg-white border-slate-200 border-l-4 border-l-slate-300"
                        }`}
                    >
                      <div className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${isAnswered ? "bg-blue-600 text-white" : "bg-sky-100 text-sky-800"
                              }`}
                          >
                            {q.id}
                          </span>
                          <span className="text-xs text-slate-500 font-medium">• {subDisplay}</span>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${isAnswered
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-400"
                            }`}
                        >
                          {isAnswered ? "✓ Sudah Dijawab" : "⏳ Belum Dijawab"}
                        </span>
                      </div>

                      <div className="text-sm font-semibold text-slate-800 mb-3">
                        {idx + 1}. {q.text} <span className="text-red-500">*</span>
                      </div>

                      {is5mSkipped ? (
                        <div className="text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
                          ℹ️ Otomatis diisi &quot;Tidak Ada&quot; karena pertanyaan sebelumnya dijawab &quot;Tidak sama sekali&quot;.
                        </div>
                      ) : q.code === "5M" ? (
                        <div className="flex flex-wrap gap-2">
                          {options.map((opt) => {
                            const selectedList = curVal ? curVal.split(",").map((s) => s.trim()).filter(Boolean) : [];
                            const checked = selectedList.includes(opt);
                            return (
                              <label
                                key={opt}
                                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs cursor-pointer ${checked
                                  ? "bg-blue-600 text-white border-blue-600"
                                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                  }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const next = checked
                                      ? selectedList.filter((x) => x !== opt)
                                      : [...selectedList, opt];
                                    setAnswersPsiko({ ...answersPsiko, [q.id]: next.join(", ") });
                                  }}
                                  className="hidden"
                                />
                                {opt}
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {options.map((opt) => {
                            const active = curVal === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  const nextAns = { ...answersPsiko, [q.id]: opt };
                                  // Auto-fill following 5M if answered Tidak sama sekali
                                  if (q.code === "4" && (opt === "Tidak sama sekali" || opt === "Tidak ada sama sekali")) {
                                    const nextQ = questions[idx + 1];
                                    if (nextQ && nextQ.code === "5M") {
                                      nextAns[nextQ.id] = "Tidak Ada";
                                    }
                                  }
                                  setAnswersPsiko(nextAns);
                                }}
                                className={`px-3.5 py-2 rounded-lg border text-xs font-medium transition ${active
                                  ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                                  }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                onClick={() => {
                  setErrorMsg(null);
                  setStep(step - 1);
                  scrollToTop();
                }}
                className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm"
              >
                ⬅️ Sebelumnya
              </button>
              <button
                onClick={() => {
                  const missing = questions.filter((q, idx) => {
                    if (q.code === "5M" && idx > 0) {
                      const prevAns = answersPsiko[questions[idx - 1].id];
                      if (prevAns === "Tidak sama sekali" || prevAns === "Tidak ada sama sekali") {
                        return false;
                      }
                    }
                    return !(answersPsiko[q.id] || "").trim();
                  });
                  if (missing.length > 0) {
                    setErrorMsg(
                      `⚠️ Masih ada ${missing.length} pertanyaan yang belum dijawab (${missing
                        .slice(0, 5)
                        .map((m) => m.id)
                        .join(", ")}). Seluruh pertanyaan wajib diisi.`
                    );
                  } else {
                    setErrorMsg(null);
                    setStep(step + 1);
                    scrollToTop();
                  }
                }}
                className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
              >
                {step === categoriesList.length ? "Tinjau & Kirim ➡️" : "Selanjutnya ➡️"}
              </button>
            </div>
          </div>
        );
      })()}

      {/* 4B. KUESIONER 2: DASS-42 (STEP 1) */}
      {selectedQ === "dass42" && consentGiven && step === 1 && (
        <div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-5 text-sm text-slate-700 space-y-2">
            <h3 className="font-bold text-slate-900">📌 Petunjuk Pengisian DASS-42:</h3>
            <p className="text-xs">
              Pilih angka yang paling sesuai dengan keadaan Anda selama <b>1 minggu terakhir (7 hari terakhir)</b>:
            </p>
            <ul className="text-xs list-disc pl-5 space-y-0.5 text-slate-600">
              <li><b>0</b> : Tidak ada atau tidak pernah</li>
              <li><b>1</b> : Sesuai dengan yang dialami sampai tingkat tertentu, atau kadang-kadang</li>
              <li><b>2</b> : Sering</li>
              <li><b>3</b> : Sangat sesuai dengan yang dialami, atau hampir setiap saat</li>
            </ul>
          </div>

          <h2 className="text-lg font-bold text-slate-900 mb-4">
            🌿 Pernyataan DASS-42 ({Object.keys(answersDass).length} dari {DASS42_QUESTIONS.length} dijawab)
          </h2>

          <div className="space-y-3">
            {DASS42_QUESTIONS.map((q) => {
              const cur = answersDass[q.id] || "";
              const isAns = cur !== "";
              return (
                <div
                  key={q.id}
                  className={`rounded-xl p-4 border ${isAns
                    ? "bg-indigo-50/60 border-indigo-300 border-l-4 border-l-indigo-600"
                    : "bg-white border-slate-200 border-l-4 border-l-slate-300"
                    }`}
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                      No. {q.no}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {isAns ? "✓ Sudah Dijawab" : "⏳ Belum Dijawab"}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-slate-800 mb-3">
                    {q.no}. {q.text} <span className="text-red-500">*</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {DASS42_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswersDass({ ...answersDass, [q.id]: opt })}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${cur === opt
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                          }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setErrorMsg(null);
                setStep(0);
                scrollToTop();
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm"
            >
              ⬅️ Kembali ke Data Diri
            </button>
            <button
              onClick={() => {
                const missing = DASS42_QUESTIONS.filter((q) => !answersDass[q.id]);
                if (missing.length > 0) {
                  setErrorMsg(
                    `⚠️ Masih ada ${missing.length} pernyataan DASS-42 yang belum dijawab (No. ${missing
                      .slice(0, 6)
                      .map((m) => m.no)
                      .join(", ")}).`
                  );
                } else {
                  setErrorMsg(null);
                  setStep(2);
                  scrollToTop();
                }
              }}
              className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
            >
              Tinjau & Kirim ➡️
            </button>
          </div>
        </div>
      )}

      {/* 4C. KUESIONER 3: MBTI (STEP 1) */}
      {selectedQ === "mbti" && consentGiven && step === 1 && (
        <div>
          <div className="bg-white border border-slate-200 rounded-2xl p-5 mb-5 text-xs text-slate-700 leading-relaxed">
            <h3 className="font-bold text-sm text-slate-900 mb-1.5">📌 Petunjuk Pengisian MBTI:</h3>
            Pilihlah antara <b>Pernyataan A atau B</b>, <b>C atau D</b>, <b>E atau F</b>, dan{" "}
            <b>G atau H</b> pada setiap baris yang paling menggambarkan diri Anda. Tidak ada
            jawaban benar atau salah.
          </div>

          <h2 className="text-lg font-bold text-slate-900 mb-4">
            🧩 Pernyataan MBTI ({Object.keys(answersMbti).length} dari 20 baris dijawab)
          </h2>

          <div className="space-y-6">
            {MBTI_SECTIONS.map((sec) => (
              <div key={sec.key} className="space-y-3">
                <div className="bg-gradient-to-r from-violet-50 to-sky-50 border-l-4 border-violet-700 px-4 py-3 rounded-lg">
                  <div className="text-xs font-bold uppercase text-violet-800">{sec.title}</div>
                  <div className="text-xs text-slate-600">
                    Pilih salah satu ({sec.left_label} atau {sec.right_label}) pada setiap baris.
                  </div>
                </div>

                {sec.items.map((item) => {
                  const cur = answersMbti[item.id] || "";
                  const isAns = cur !== "";
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl p-4 border ${isAns
                        ? "bg-violet-50/50 border-violet-300 border-l-4 border-l-violet-600"
                        : "bg-white border-slate-200 border-l-4 border-l-slate-300"
                        }`}
                    >
                      <div className="flex justify-between items-center mb-2.5">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-violet-100 text-violet-800">
                          {sec.key}-{item.no}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {isAns ? "✓ Sudah Dijawab" : "⏳ Belum Dijawab"}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setAnswersMbti({ ...answersMbti, [item.id]: sec.left_code })}
                          className={`text-left p-3 rounded-xl border text-xs leading-relaxed transition ${cur === sec.left_code
                            ? "bg-violet-600 text-white border-violet-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                            }`}
                        >
                          <div className="font-bold mb-0.5">{sec.left_label}</div>
                          <div>{item.left_text}</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAnswersMbti({ ...answersMbti, [item.id]: sec.right_code })}
                          className={`text-left p-3 rounded-xl border text-xs leading-relaxed transition ${cur === sec.right_code
                            ? "bg-violet-600 text-white border-violet-600 shadow-sm"
                            : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                            }`}
                        >
                          <div className="font-bold mb-0.5">{sec.right_label}</div>
                          <div>{item.right_text}</div>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setErrorMsg(null);
                setStep(0);
                scrollToTop();
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm"
            >
              ⬅️ Kembali ke Data Diri
            </button>
            <button
              onClick={() => {
                const allItems = MBTI_SECTIONS.flatMap((s) => s.items.map((it) => ({ ...it, sec: s.key })));
                const missing = allItems.filter((it) => !answersMbti[it.id]);
                if (missing.length > 0) {
                  setErrorMsg(
                    `⚠️ Masih ada ${missing.length} baris MBTI yang belum dijawab (${missing
                      .slice(0, 6)
                      .map((m) => `${m.sec}-${m.no}`)
                      .join(", ")}).`
                  );
                } else {
                  setErrorMsg(null);
                  setStep(2);
                  scrollToTop();
                }
              }}
              className="py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm"
            >
              Tinjau & Kirim ➡️
            </button>
          </div>
        </div>
      )}

      {/* 4D. VAS-F STEP 0: DEMOGRAFI PENGEMUDI */}
      {selectedQ === "vasf" && consentGiven && step === 0 && (
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            👤 Langkah 1 dari 3: Demografi Pengemudi
          </h2>
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs mb-5">
            ℹ️ <b>Seluruh kolom bertanda bintang (*) wajib diisi.</b> Identitas dan jawaban yang Anda
            berikan bersifat rahasia, serta tidak memengaruhi penilaian kinerja Anda.
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Kolom Kiri */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Inisial *
                </label>
                <input
                  type="text"
                  value={driverBiodata.nama}
                  onChange={(e) => setDriverBiodata({ ...driverBiodata, nama: e.target.value })}
                  placeholder="Contoh: A.S. atau nama inisial"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Usia (Tahun) *
                </label>
                <input
                  type="number"
                  min={15}
                  max={90}
                  value={driverBiodata.usia_tahun ?? ""}
                  onChange={(e) =>
                    setDriverBiodata({
                      ...driverBiodata,
                      usia_tahun: e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  placeholder="Contoh: 35"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tinggi Badan (Cm) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={driverBiodata.tinggi_badan ?? ""}
                    onChange={(e) =>
                      setDriverBiodata({
                        ...driverBiodata,
                        tinggi_badan: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Contoh: 170"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Berat Badan (Kg) *
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={200}
                    value={driverBiodata.berat_badan ?? ""}
                    onChange={(e) =>
                      setDriverBiodata({
                        ...driverBiodata,
                        berat_badan: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Contoh: 68"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Pendidikan *</label>
                <div className="space-y-1.5">
                  {DRIVER_PENDIDIKAN_OPTIONS.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${driverBiodata.pendidikan === opt
                          ? "bg-[#0B1F3A]/5 border-[#0B1F3A] text-slate-900 font-semibold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <input
                        type="radio"
                        name="driver_pendidikan"
                        checked={driverBiodata.pendidikan === opt}
                        onChange={() => setDriverBiodata({ ...driverBiodata, pendidikan: opt })}
                        className="accent-[#0B1F3A]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Kolom Kanan */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status Pernikahan *
                </label>
                <div className="space-y-1.5">
                  {DRIVER_STATUS_KAWIN_OPTIONS.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${driverBiodata.status_perkawinan === opt
                          ? "bg-[#0B1F3A]/5 border-[#0B1F3A] text-slate-900 font-semibold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <input
                        type="radio"
                        name="driver_status_kawin"
                        checked={driverBiodata.status_perkawinan === opt}
                        onChange={() =>
                          setDriverBiodata({ ...driverBiodata, status_perkawinan: opt })
                        }
                        className="accent-[#0B1F3A]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sudah berapa lama Anda bekerja sebagai pengemudi/supir (baik di perusahaan tempat
                  Anda bekerja saat ini ataupun sebelumnya)? *
                </label>
                <div className="space-y-1.5">
                  {DRIVER_MASA_KERJA_OPTIONS.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${driverBiodata.masa_kerja_pengemudi === opt
                          ? "bg-[#0B1F3A]/5 border-[#0B1F3A] text-slate-900 font-semibold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <input
                        type="radio"
                        name="driver_masa_kerja"
                        checked={driverBiodata.masa_kerja_pengemudi === opt}
                        onChange={() =>
                          setDriverBiodata({ ...driverBiodata, masa_kerja_pengemudi: opt })
                        }
                        className="accent-[#0B1F3A]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status hubungan kerja Anda dengan perusahaan saat ini *
                </label>
                <div className="space-y-1.5">
                  {DRIVER_HUBUNGAN_KERJA_OPTIONS.map((opt) => (
                    <label
                      key={opt}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs cursor-pointer transition ${driverBiodata.status_hubungan_kerja === opt
                          ? "bg-[#0B1F3A]/5 border-[#0B1F3A] text-slate-900 font-semibold"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                      <input
                        type="radio"
                        name="driver_hubungan_kerja"
                        checked={driverBiodata.status_hubungan_kerja === opt}
                        onChange={() =>
                          setDriverBiodata({ ...driverBiodata, status_hubungan_kerja: opt })
                        }
                        className="accent-[#0B1F3A]"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs whitespace-pre-line">
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setConsentGiven(false);
                setErrorMsg(null);
                scrollToTop();
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm"
            >
              ⬅️ Kembali ke Persetujuan
            </button>
            <button
              type="button"
              onClick={() => {
                const errs = validateDriverBiodata();
                if (errs.length > 0) {
                  setErrorMsg(errs.join("\n"));
                } else {
                  setErrorMsg(null);
                  setStep(1);
                  scrollToTop();
                }
              }}
              className="py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white font-semibold text-sm transition-colors"
            >
              Lanjut ke Skrining VAS-F ➡️
            </button>
          </div>
        </div>
      )}

      {/* 4E. VAS-F STEP 1: 18 SLIDER SKALA 0–100 MM */}
      {selectedQ === "vasf" && consentGiven && step === 1 && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-xl font-bold text-slate-900">
              📏 Langkah 2 dari 3: Skrining Kondisi Kelelahan Pengemudi (VAS-F)
            </h2>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#0B1F3A]/10 text-[#0B1F3A]">
              {Object.keys(answersVasf).length} / {VASF_ITEMS.length} butir terisi
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs leading-relaxed mb-5 space-y-1">
            <div>
              <b>Petunjuk:</b> Geser penanda pada setiap garis skala (<b>0 – 100 mm</b>) hingga
              menunjukkan posisi yang paling menggambarkan kondisi yang Anda rasakan saat ini.
            </div>
            <div>
              Isilah sesuai dengan apa yang benar-benar Anda rasakan.{" "}
              <b>Identitas dan jawaban bersifat rahasia serta tidak memengaruhi penilaian kinerja Anda.</b>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-[#0B1F3A] transition-all duration-300"
              style={{
                width: `${Math.round((Object.keys(answersVasf).length / VASF_ITEMS.length) * 100)}%`,
              }}
            />
          </div>

          <div className="space-y-4">
            {VASF_ITEMS.map((item) => {
              const isAnswered = answersVasf[item.id] !== undefined;
              const currentVal = isAnswered ? answersVasf[item.id] : 50;
              const isFatigue = item.type === "Fatigue";

              return (
                <div
                  key={item.id}
                  className={`bg-white border rounded-2xl p-5 shadow-sm transition ${isAnswered ? "border-slate-200" : "border-amber-200/80"
                    }`}
                >
                  {/* Item Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold">
                        {item.no}
                      </span>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isFatigue
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}
                      >
                        {item.type} ({item.polarity})
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold tabular-nums ${isAnswered
                          ? "bg-[#0B1F3A] text-white"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                    >
                      {isAnswered ? `${currentVal} mm` : "Belum dipilih — geser slider"}
                    </span>
                  </div>

                  {/* Left & Right Bilingual Anchors */}
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div className="text-left">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                        0 mm
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {item.left_id}
                      </div>
                      <div className="text-[11px] italic text-slate-500 mt-0.5">
                        {item.left_en}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                        100 mm
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                        {item.right_id}
                      </div>
                      <div className="text-[11px] italic text-slate-500 mt-0.5">
                        {item.right_en}
                      </div>
                    </div>
                  </div>

                  {/* 100mm Range Slider */}
                  <div className="pt-1">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={currentVal}
                      aria-label={`Butir ${item.no}: ${item.left_id} hingga ${item.right_id} (0 sampai 100 mm)`}
                      onChange={(e) =>
                        setAnswersVasf((prev) => ({
                          ...prev,
                          [item.id]: Number(e.target.value),
                        }))
                      }
                      onMouseDown={() => {
                        if (!isAnswered) {
                          setAnswersVasf((prev) => ({ ...prev, [item.id]: currentVal }));
                        }
                      }}
                      onTouchStart={() => {
                        if (!isAnswered) {
                          setAnswersVasf((prev) => ({ ...prev, [item.id]: currentVal }));
                        }
                      }}
                      className={`w-full h-2.5 rounded-lg cursor-pointer ${isFatigue ? "accent-rose-600" : "accent-emerald-600"
                        }`}
                    />
                    <div className="flex justify-between text-[10px] font-semibold text-slate-400 mt-1.5 tabular-nums select-none">
                      <span>0 mm</span>
                      <span>25 mm</span>
                      <span>50 mm</span>
                      <span>75 mm</span>
                      <span>100 mm</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {errorMsg && (
            <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep(0);
                scrollToTop();
              }}
              className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm"
            >
              ⬅️ Kembali ke Demografi
            </button>
            <button
              type="button"
              onClick={() => {
                const missing = VASF_ITEMS.filter((it) => answersVasf[it.id] === undefined);
                if (missing.length > 0) {
                  setErrorMsg(
                    `Masih ada ${missing.length} butir VAS-F yang belum digeser/dipilih (No. ${missing
                      .slice(0, 8)
                      .map((m) => m.no)
                      .join(", ")}${missing.length > 8 ? ", ..." : ""}).`
                  );
                } else {
                  setErrorMsg(null);
                  setStep(2);
                  scrollToTop();
                }
              }}
              className="py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white font-semibold text-sm transition-colors"
            >
              Tinjau &amp; Kirim ➡️
            </button>
          </div>
        </div>
      )}

      {/* 5. REVIEW & SUBMIT STEP (Psikososial Step 9, DASS-42/MBTI/VAS-F Step 2) */}
      {selectedQ !== null &&
        consentGiven &&
        ((selectedQ === "psikososial" && step === categoriesList.length + 1) ||
          ((selectedQ === "dass42" || selectedQ === "mbti" || selectedQ === "vasf") && step === 2)) && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-3">
              📋 Tinjau & Kirim Jawaban Survei
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {selectedQ === "vasf" ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 text-sm space-y-1.5">
                  <h3 className="font-bold text-slate-900 mb-2">👤 Ringkasan Demografi Pengemudi</h3>
                  <div><b>Nama Inisial:</b> {driverBiodata.nama}</div>
                  <div><b>Usia:</b> {driverBiodata.usia_tahun} Tahun</div>
                  <div>
                    <b>Tinggi / Berat Badan:</b> {driverBiodata.tinggi_badan} Cm /{" "}
                    {driverBiodata.berat_badan} Kg
                  </div>
                  <div><b>Pendidikan:</b> {driverBiodata.pendidikan}</div>
                  <div><b>Status Pernikahan:</b> {driverBiodata.status_perkawinan}</div>
                  <div><b>Masa Kerja Pengemudi:</b> {driverBiodata.masa_kerja_pengemudi}</div>
                  <div><b>Status Hubungan Kerja:</b> {driverBiodata.status_hubungan_kerja}</div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 text-sm space-y-1.5">
                  <h3 className="font-bold text-slate-900 mb-2">👤 Ringkasan Biodata</h3>
                  <div><b>Asal Bidang:</b> {biodata.bidang}</div>
                  <div><b>Nama / Inisial:</b> {biodata.nama}</div>
                  <div><b>Jenis Kelamin:</b> {biodata.gender}</div>
                  <div><b>Rentang Usia:</b> {biodata.usia}</div>
                  <div><b>Masa Kerja:</b> {biodata.masa_kerja}</div>
                  <div><b>Jabatan:</b> {biodata.jabatan}</div>
                  <div>
                    <b>Riwayat Penyakit:</b> {biodata.riwayat_penyakit}
                    {biodata.riwayat_penyakit === "Ya" ? ` (${biodata.nama_penyakit})` : ""}
                  </div>
                  <div>
                    <b>BB / TB:</b> {biodata.berat_badan} kg / {biodata.tinggi_badan} cm
                  </div>
                  <div><b>Status Pernikahan:</b> {biodata.status_perkawinan}</div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 mb-2">📊 Kelengkapan Pengisian</h3>
                  <div className="text-3xl font-extrabold text-emerald-600 my-2">100% Lengkap</div>
                  <p className="text-xs text-slate-500">
                    Seluruh pertanyaan pada kuesioner{" "}
                    <b>
                      {selectedQ === "psikososial"
                        ? "Faktor Psikososial"
                        : selectedQ === "dass42"
                          ? "DASS-42"
                          : selectedQ === "mbti"
                            ? "MBTI"
                            : "Skrining Kondisi Kelelahan Pengemudi (VAS-F — 18 butir)"}
                    </b>{" "}
                    siap dikirim dan disimpan ke Google Spreadsheet.
                  </p>
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                ⚠️ {errorMsg}
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                onClick={() => setStep(selectedQ === "psikososial" ? categoriesList.length : 1)}
                className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm"
              >
                ⬅️ Kembali Periksa Jawaban
              </button>
              <button
                disabled={submitting}
                onClick={() => handleSubmit(selectedQ)}
                className="sm:col-span-2 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm"
              >
                {submitting
                  ? "Menyimpan ke Spreadsheet..."
                  : selectedQ === "mbti"
                    ? "🚀 Kirim & Lihat Hasil MBTI"
                    : selectedQ === "vasf"
                      ? "🚀 Kirim & Lihat Ringkasan VAS-F"
                      : "🚀 Kirim Jawaban Survei Sekarang"}
              </button>
            </div>
          </div>
        )}

      {/* 6A. THANK YOU PAGE (PSIKOSOSIAL & DASS-42) */}
      {(selectedQ === "psikososial" || selectedQ === "dass42") &&
        consentGiven &&
        ((selectedQ === "psikososial" && step === 10) || (selectedQ === "dass42" && step === 3)) && (
          <div className="space-y-5">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-700 text-white rounded-2xl p-8 text-center shadow-lg">
              <div className="text-5xl mb-2">🎉</div>
              <h2 className="text-2xl font-bold mb-2">Terima Kasih Atas Partisipasi Anda!</h2>
              <p className="text-emerald-50 text-sm max-w-xl mx-auto">
                Jawaban kuesioner Anda telah berhasil dikirim dan tersimpan dengan aman ke dalam
                sistem database.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-xl p-4">
                <div className="text-xs font-semibold uppercase text-slate-500">🏷️ ID Responden</div>
                <div className="text-xl font-bold text-slate-900 mt-1">{result?.id_responden || "-"}</div>
              </div>
              <div className="bg-white border border-slate-200 border-l-4 border-l-blue-500 rounded-xl p-4">
                <div className="text-xs font-semibold uppercase text-slate-500">🏢 Asal Bidang</div>
                <div className="text-base font-bold text-slate-900 mt-1">{biodata.bidang}</div>
              </div>
              <div className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-xl p-4">
                <div className="text-xs font-semibold uppercase text-slate-500">📡 Status Penyimpanan</div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  {result?.gsheet_saved ? "Google Sheets Aktif" : "Tersimpan Lokal"}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-700 space-y-3 leading-relaxed">
              <h3 className="font-bold text-slate-900">ℹ️ Catatan & Informasi untuk Responden</h3>
              <p>
                Terima kasih atas partisipasi Bapak/Ibu dalam kegiatan Survei Pemetaan Faktor
                Psikososial dan Kesehatan Mental Pegawai di lingkungan Direktorat Pengujian,
                Promosi, dan Pengendalian Keselamatan dan Kesehatan Kerja, Kementerian
                Ketenagakerjaan.
              </p>
              <p>
                Seluruh data dan jawaban yang Bapak/Ibu berikan dijaga kerahasiaannya, bersifat
                anonim, dan tidak digunakan untuk penilaian kinerja individu. Hasil survei akan
                diolah secara agregat (kelompok) untuk kepentingan evaluasi lingkungan kerja serta
                pengembangan organisasi.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={resetAll}
                className="py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
              >
                📝 Kembali ke Pilihan Kuesioner / Responden Baru
              </button>
              {isAdmin && (
                <button
                  onClick={() => onGoToDashboard(selectedQ)}
                  className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-sm"
                >
                  📊 Buka Dashboard Analisis (Mode Admin)
                </button>
              )}
            </div>
          </div>
        )}

      {/* 6B. MBTI RESULT REPORT */}
      {selectedQ === "mbti" && consentGiven && step === 3 && (
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-violet-900 via-blue-600 to-teal-600 text-white rounded-2xl p-8 text-center shadow-lg">
            <div className="text-xs uppercase tracking-widest text-violet-200 font-bold mb-2">
              🧩 Report Hasil Kuesioner MBTI
            </div>
            <div className="text-5xl font-extrabold tracking-[0.25em] my-2">
              {result?.mbti_type || "----"}
            </div>
            <p className="text-sky-100 text-sm">
              Terima kasih <b>{biodata.nama}</b>! Hasil MBTI Anda telah berhasil direkam dan
              disimpan ke spreadsheet.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { l: "E", r: "I", lbl: "Sumber Energi", col: "border-t-blue-500 text-blue-600" },
              { l: "S", r: "N", lbl: "Menerima Informasi", col: "border-t-emerald-500 text-emerald-600" },
              { l: "T", r: "F", lbl: "Mengambil Keputusan", col: "border-t-amber-500 text-amber-600" },
              { l: "J", r: "P", lbl: "Mengatur Kehidupan", col: "border-t-violet-500 text-violet-600" },
            ].map((d) => {
              const lv = result?.counts?.[d.l] ?? 0;
              const rv = result?.counts?.[d.r] ?? 0;
              const win = lv >= rv ? d.l : d.r;
              return (
                <div
                  key={d.l}
                  className={`bg-white border border-slate-200 border-t-4 ${d.col.split(" ")[0]} rounded-xl p-4 text-center`}
                >
                  <div className="text-[11px] font-semibold uppercase text-slate-500">{d.lbl}</div>
                  <div className={`text-3xl font-extrabold my-1 ${d.col.split(" ")[1]}`}>{win}</div>
                  <div className="text-xs text-slate-500">
                    <b>{d.l}</b>: {lv}/5 | <b>{d.r}</b>: {rv}/5
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-slate-900">📝 Catatan & Penjelasan Hasil Tipe MBTI Anda</h3>
            {MBTI_DIMENSION_NOTES.map((n) => {
              const [pl, pr] = n.pair;
              const win = (result?.counts?.[pl] ?? 0) >= (result?.counts?.[pr] ?? 0) ? pl : pr;
              return (
                <div key={n.title} className="space-y-1.5">
                  <div className="font-bold text-sm text-slate-900">{n.title}</div>
                  <div
                    className={`text-xs px-3 py-2 rounded-lg ${win === pl
                      ? "bg-blue-50 border-l-4 border-blue-600 font-semibold text-slate-900"
                      : "text-slate-500"
                      }`}
                  >
                    - <b>{pl}</b>: {String(n[pl])} {win === pl ? "✅ (Kecenderungan Anda)" : ""}
                  </div>
                  <div
                    className={`text-xs px-3 py-2 rounded-lg ${win === pr
                      ? "bg-blue-50 border-l-4 border-blue-600 font-semibold text-slate-900"
                      : "text-slate-500"
                      }`}
                  >
                    - <b>{pr}</b>: {String(n[pr])} {win === pr ? "✅ (Kecenderungan Anda)" : ""}
                  </div>
                </div>
              );
            })}
            <hr className="border-slate-200" />
            <div className="text-xs text-slate-500">
              🏷️ ID: <b>{result?.id_responden || "-"}</b> | 🏢 Bidang: <b>{biodata.bidang}</b> | 📡{" "}
              {result?.gsheet_saved ? "Tersinkronisasi ke Google Sheets (Data_MBTI)" : "Tersimpan Lokal"}
            </div>
          </div>

          <button
            onClick={resetAll}
            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm"
          >
            📝 Kembali ke Pilihan Kuesioner / Responden Baru
          </button>
        </div>
      )}

      {/* 6C. VAS-F RESULT SUMMARY */}
      {selectedQ === "vasf" && consentGiven && step === 3 && (
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-[#0B1F3A] via-[#132E54] to-[#1D4273] text-white rounded-2xl p-8 text-center shadow-lg">
            <div className="text-xs uppercase tracking-widest text-slate-300 font-bold mb-2">
              Skrining Kondisi Kelelahan Pengemudi (VAS-F)
            </div>
            <h2 className="text-2xl font-extrabold mb-2">Terima Kasih Atas Partisipasi Anda!</h2>
            <p className="text-slate-200 text-sm max-w-xl mx-auto">
              Jawaban skrining Anda telah berhasil direkam dan disimpan dengan aman ke dalam sistem.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 border-l-4 border-l-[#0B1F3A] rounded-xl p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">ID Responden</div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {result?.id_responden || "-"}
              </div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-rose-500 rounded-xl p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">
                Fatigue (Unfavorable)
              </div>
              <div className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">
                {result?.fatigue_mean ?? 0} mm
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Kategori: <b>{result?.fatigue_category || "-"}</b> (13 butir)
              </div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-xl p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">
                Energy (Favorable)
              </div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                {result?.energy_mean ?? 0} mm
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Kategori: <b>{result?.energy_category || "-"}</b> (5 butir)
              </div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-xl p-4">
              <div className="text-xs font-semibold uppercase text-slate-500">Status Penyimpanan</div>
              <div className="text-sm font-bold text-slate-900 mt-1">
                {result?.gsheet_saved ? "Google Sheets (Data_VASF)" : "Tersimpan Lokal"}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={resetAll}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white font-semibold text-sm transition-colors"
          >
            📝 Kembali ke Pilihan Kuesioner / Responden Baru
          </button>
        </div>
      )}
    </div>
  );
}

