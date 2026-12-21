"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  HeartHandshake,
  BookOpen,
  Briefcase,
  Brain,
  Users,
  ChevronDown,
  ChevronUp,
  X,
  ClipboardList,
} from "lucide-react";

export type PortalNavTarget = "beranda" | "edukasi" | "alat-ukur" | "panduan";

interface NavigateProps {
  onNavigate: (target: PortalNavTarget) => void;
}

/* =====================================================================
   1. BERANDA VIEW
   ===================================================================== */
export function BerandaView({ onNavigate }: NavigateProps) {
  return (
    <div className="flex flex-col gap-10 lg:gap-12">
      {/* Hero Section (Biru Dongker #0B1F3A) */}
      <section
        aria-labelledby="landing-title"
        className="rounded-2xl bg-gradient-to-br from-[#0B1F3A] via-[#132E54] to-[#1D4273] text-white p-6 sm:p-8 lg:p-10 shadow-md"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 flex flex-col items-start gap-4">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white text-[#0B1F3A] text-xs font-bold uppercase tracking-wide">
              <ShieldCheck className="w-4 h-4 text-[#0B1F3A]" />
              <span>Keselamatan &amp; Kesehatan Kerja (K3)</span>
            </span>

            <h1
              id="landing-title"
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight text-balance"
            >
              Menjaga Kesehatan Mental &amp; Psikososial di Lingkungan Kerja
            </h1>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
              Pahami faktor psikososial yang memengaruhi keselamatan dan kenyamanan kerja, pelajari
              panduan pencegahan stres kerja, dan akses alat ukur psikologi terstandar saat Anda
              siap.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate("alat-ukur")}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0B1F3A] text-sm font-bold hover:bg-slate-100 shadow-sm transition-colors"
              >
                <span>Buka Halaman Asesmen</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("edukasi")}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/40 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
              >
                <span>Pelajari Edukasi K3</span>
              </button>
            </div>
          </div>

          {/* Right Highlight Metric Box */}
          <div className="lg:col-span-4 bg-white text-slate-900 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B1F3A]/10 text-[#0B1F3A] shrink-0">
                <HeartHandshake className="w-5 h-5" />
              </span>
              <h2 className="text-base font-bold text-slate-900">Pendekatan Preventif K3</h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Kesehatan mental sama pentingnya dengan keselamatan fisik. Portal ini membantu pekerja
              dan tim K3 mengenali risiko psikososial lebih dini.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200">
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-[#0B1F3A] tabular-nums">100%</span>
                <span className="text-xs font-semibold text-slate-500">Data Rahasia</span>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-extrabold text-[#1D4ED8] tabular-nums">4</span>
                <span className="text-xs font-semibold text-slate-500">Instrumen K3</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: 3 Pillars of Mental Health in K3 */}
      <section aria-labelledby="pilar-heading" className="flex flex-col gap-6">
        <header className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-[#0B1F3A]" />
            <h2 id="pilar-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Pilar Kesehatan Mental dalam K3
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-2xl">
            Aspek psikologis dan sosial di tempat kerja yang perlu dipahami sebelum melakukan
            pengukuran.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-[#1D4ED8] shrink-0">
                <Briefcase className="w-5 h-5" />
              </span>
              <h3 className="text-base font-bold text-slate-900">Faktor Psikososial Kerja</h3>
            </header>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mencakup tuntutan beban kerja, kejelasan peran, pola kepemimpinan, serta hubungan
              antar rekan kerja yang memengaruhi kenyamanan sehari-hari.
            </p>
          </article>

          <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 shrink-0">
                <Brain className="w-5 h-5" />
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Deteksi Dini Stres &amp; Kelelahan
              </h3>
            </header>
            <p className="text-sm text-slate-600 leading-relaxed">
              Mengenali gejala kelelahan emosional, kecemasan, dan stres kerja sejak awal membantu
              mencegah penurunan fokus serta risiko kecelakaan kerja.
            </p>
          </article>

          <article className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
            <header className="flex items-center gap-3">
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#0B1F3A]/10 text-[#0B1F3A] shrink-0">
                <Users className="w-5 h-5" />
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Budaya Kerja Aman &amp; Suportif
              </h3>
            </header>
            <p className="text-sm text-slate-600 leading-relaxed">
              Lingkungan kerja yang terbuka terhadap isu kesehatan mental mendorong komunikasi sehat
              antara pekerja, tim HR, dan pengawas K3.
            </p>
          </article>
        </div>
      </section>

      {/* Section 2: How Measurement Works + Callout to Alat Ukur Page */}
      <section
        aria-labelledby="alur-heading"
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex flex-col gap-1">
            <h2 id="alur-heading" className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Siap Melakukan Pengukuran Psikososial?
            </h2>
            <p className="text-sm text-slate-600">
              Seluruh kuesioner tersedia di halaman khusus Alat Ukur dengan panduan pengisian yang
              jelas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alat-ukur")}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold shadow-sm transition-colors shrink-0"
          >
            <span>Lihat Semua Asesmen</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-blue-50 text-[#1D4ED8] text-xs font-bold shrink-0 tabular-nums">
              1
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-slate-900">Pilih Instrumen</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Tentukan alat ukur sesuai tujuan—mulai dari survei faktor psikososial K3 hingga
                skrining emosional.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold shrink-0 tabular-nums">
              2
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-slate-900">Isi Secara Rahasia</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Jawaban Anda terlindungi dan digunakan untuk pemetaan awal kondisi kesehatan mental
                kerja.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#0B1F3A]/10 text-[#0B1F3A] text-xs font-bold shrink-0 tabular-nums">
              3
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-slate-900">Hasil &amp; Tindak Lanjut</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Ringkasan skor membantu Anda dan tim K3 menentukan langkah pencegahan atau
                konsultasi lanjut.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* =====================================================================
   2. EDUKASI K3 VIEW
   ===================================================================== */
type TopicKey = "all" | "psikososial" | "stres" | "regulasi";

interface ArticleItem {
  id: string;
  topic: Exclude<TopicKey, "all">;
  tag: string;
  tagClass: string;
  linkClass: string;
  title: string;
  excerpt: string;
  body: string;
  recommendation: string;
}

const ARTICLES: ArticleItem[] = [
  {
    id: "burnout",
    topic: "stres",
    tag: "STRES & BURNOUT",
    tagClass: "bg-indigo-50 text-indigo-700",
    linkClass: "text-indigo-700",
    title: "Membedakan Stres Kerja Normal dan Burnout",
    excerpt:
      "Kenali tiga gejala utama burnout—kelelahan emosional, sinisme terhadap pekerjaan, dan penurunan efektivitas.",
    body: "Stres kerja jangka pendek umumnya mereda setelah istirahat, sedangkan burnout ditandai oleh kelelahan fisik dan emosional yang menetap, rasa terasing dari pekerjaan, serta menurunnya rasa pencapaian. Pengenalan dini membantu pekerja dan atasan menyesuaikan beban kerja sebelum berdampak pada keselamatan.",
    recommendation: "Kuesioner DASS-42 (Skrining Depresi, Kecemasan, dan Stres)",
  },
  {
    id: "kecelakaan",
    topic: "psikososial",
    tag: "FAKTOR PSIKOSOSIAL",
    tagClass: "bg-blue-50 text-[#1D4ED8]",
    linkClass: "text-[#1D4ED8]",
    title: "Dampak Kelelahan Mental terhadap Kecelakaan Kerja",
    excerpt:
      "Tekanan mental kronis menurunkan kewaspadaan dan memperpanjang waktu reaksi saat mengoperasikan peralatan berisiko.",
    body: "Kelelahan mental mengurangi fokus, memperlambat pengambilan keputusan, dan meningkatkan risiko kesalahan prosedur. Menjaga beban kerja yang proporsional, kejelasan peran, serta waktu pemulihan yang memadai adalah bagian penting dari pencegahan kecelakaan K3.",
    recommendation: "Survei Faktor Psikososial & Kuesioner DASS-42",
  },
  {
    id: "tindaklanjut",
    topic: "regulasi",
    tag: "PENERAPAN K3",
    tagClass: "bg-[#0B1F3A]/10 text-[#0B1F3A]",
    linkClass: "text-[#0B1F3A]",
    title: "Peran Tim K3 & HR dalam Tindak Lanjut Skrining",
    excerpt:
      "Bagaimana data agregat kuesioner digunakan untuk merancang perbaikan beban kerja dan budaya kerja suportif.",
    body: "Hasil survei psikososial dianalisis secara agregat per unit kerja untuk menjaga privasi individu, lalu ditindaklanjuti melalui penyesuaian beban kerja, pelatihan kepemimpinan suportif, perbaikan komunikasi tim, serta rujukan konseling bila diperlukan.",
    recommendation: "Survei Faktor Psikososial & Kuesioner MBTI",
  },
];

const TOPIC_CHIPS: { key: TopicKey; label: string }[] = [
  { key: "all", label: "Semua Topik" },
  { key: "psikososial", label: "Faktor Psikososial" },
  { key: "stres", label: "Stres & Burnout" },
  { key: "regulasi", label: "Penerapan K3" },
];

export function EdukasiView({ onNavigate }: NavigateProps) {
  const [selectedTopic, setSelectedTopic] = useState<TopicKey>("all");
  const [activeArticle, setActiveArticle] = useState<ArticleItem | null>(null);

  const visibleArticles =
    selectedTopic === "all"
      ? ARTICLES
      : ARTICLES.filter((article) => article.topic === selectedTopic);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="inline-flex self-start items-center px-3 py-1 rounded-full bg-[#0B1F3A]/10 text-[#0B1F3A] text-xs font-bold uppercase tracking-wide">
              Pustaka Edukasi K3
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Edukasi Kesehatan Mental &amp; Psikososial Kerja
            </h1>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("beranda")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke Beranda</span>
          </button>
        </div>

        {/* Topic Filter Chips */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter topik edukasi K3">
          {TOPIC_CHIPS.map((chip) => {
            const active = selectedTopic === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedTopic(chip.key)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${active
                    ? "bg-[#0B1F3A] text-white shadow-sm"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {visibleArticles.map((article) => (
          <article
            key={article.id}
            className="h-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-5"
          >
            <div className="flex flex-col gap-3">
              <span
                className={`inline-flex self-start px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${article.tagClass}`}
              >
                {article.tag}
              </span>
              <h2 className="text-base font-bold text-slate-900 leading-snug">{article.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{article.excerpt}</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveArticle(article)}
              className={`inline-flex items-center gap-1.5 text-sm font-semibold hover:underline self-start ${article.linkClass}`}
            >
              <span>Baca selengkapnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </article>
        ))}
      </div>

      {/* Article Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-[#0B1F3A]/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="article-modal-title"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 sm:p-7 shadow-xl flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="flex flex-col gap-2">
                <span
                  className={`inline-flex self-start px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${activeArticle.tagClass}`}
                >
                  {activeArticle.tag}
                </span>
                <h2 id="article-modal-title" className="text-lg font-extrabold text-slate-900">
                  {activeArticle.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Tutup artikel"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <p className="text-sm text-slate-600 leading-relaxed">{activeArticle.body}</p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-1">
              <span className="text-xs font-bold uppercase tracking-wide text-[#0B1F3A]">
                Rekomendasi Alat Ukur Terkait
              </span>
              <span className="text-sm font-medium text-slate-800">
                {activeArticle.recommendation}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveArticle(null);
                  onNavigate("alat-ukur");
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Buka Asesmen</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =====================================================================
   3. PANDUAN VIEW
   ===================================================================== */
const FAQ_ITEMS = [
  {
    q: "Apakah atasan bisa melihat jawaban saya?",
    a: "Tidak. Laporan untuk manajemen K3 disajikan dalam bentuk rekapitulasi agregat per unit/bidang tanpa menampilkan identitas jawaban per individu.",
  },
  {
    q: "Apakah hasil skrining berarti diagnosis medis?",
    a: "Bukan. Alat ukur ini berfungsi sebagai skrining awal kesehatan mental dan pemetaan faktor psikososial kerja, bukan penetapan diagnosis klinis.",
  },
  {
    q: "Di mana data jawaban survei disimpan?",
    a: "Jawaban Anda tersimpan secara aman dan terintegrasi langsung ke sistem penyimpanan Google Spreadsheet yang hanya dapat diakses oleh administrator K3 berwenang.",
  },
];

export function PanduanView({ onNavigate }: NavigateProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <span className="inline-flex self-start items-center px-3 py-1 rounded-full bg-blue-50 text-[#1D4ED8] text-xs font-bold uppercase tracking-wide">
            Panduan Responden
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Panduan Pengisian &amp; Kerahasiaan Data
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("beranda")}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Kapan Menggunakan Tiap Alat Ukur */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Kapan Menggunakan Tiap Alat Ukur?
          </h2>
          <div className="flex flex-col divide-y divide-slate-200">
            <div className="py-4 first:pt-1 flex flex-col gap-1">
              <span className="text-sm font-bold text-[#1D4ED8]">Survei Faktor Psikososial</span>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan saat mengevaluasi kondisi lingkungan kerja tim atau unit kerja (beban kerja,
                organisasi kerja, kepemimpinan, dan dukungan sosial).
              </p>
            </div>
            <div className="py-4 flex flex-col gap-1">
              <span className="text-sm font-bold text-indigo-700">Kuesioner DASS-42</span>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan untuk skrining mandiri gejala emosional individu meliputi tingkat stres,
                kecemasan, dan suasana hati tertekan.
              </p>
            </div>
            <div className="py-4 flex flex-col gap-1">
              <span className="text-sm font-bold text-[#0B1F3A]">Kuesioner MBTI</span>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan untuk mengenali preferensi komunikasi, gaya kerja, dan kecenderungan
                pengambilan keputusan dalam tim K3.
              </p>
            </div>
            <div className="py-4 last:pb-1 flex flex-col gap-1">
              <span className="text-sm font-bold text-amber-700">
                Skrining Kondisi Kelelahan Pengemudi (VAS-F)
              </span>
              <p className="text-sm text-slate-600 leading-relaxed">
                Gunakan untuk skrining kondisi kelelahan (Fatigue / Unfavorable) dan tingkat energi
                (Energy / Favorable) pengemudi menggunakan skala slider 0–100 mm.
              </p>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate("alat-ukur")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-semibold transition-colors"
            >
              <span>Mulai Isi Asesmen</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right: FAQ Accordion */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
          <h2 className="text-lg font-extrabold text-slate-900">Pertanyaan Umum</h2>
          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-900 transition-colors"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-4 py-3 text-sm text-slate-600 leading-relaxed bg-white border-t border-slate-200">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

