"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  PieChart,
  Pie,
  ReferenceLine,
  CartesianGrid,
} from "recharts";
import * as XLSX from "xlsx";
import type { DataRow, SurveyConfig } from "@/lib/types";
import {
  BIDANG_OPTIONS,
  BIDANG_COLOR_MAP,
  DIMENSION_COLUMNS,
  SUBDIMENSIONS_BY_CATEGORY,
  SUBDIMENSION_COLUMNS,
  getScoreLevel,
  getSubdimensionStatus,
} from "@/lib/scoring";

interface Props {
  rows: DataRow[];
  source: string;
  config: SurveyConfig;
  onRefresh: () => void;
}

function meanOf(rows: DataRow[], col: string): number {
  const vals = rows.map((r) => Number(r[col])).filter((n) => !Number.isNaN(n));
  if (vals.length === 0) return 0;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

type ModalState =
  | { type: "dim"; dimKey: string }
  | { type: "sub"; subKey: string }
  | { type: "bidang"; bidang: string; dimKey: string }
  | null;

export default function PsikososialDashboard({ rows, source, config, onRefresh }: Props) {
  const categories = Object.keys(config.survey_questions);

  const [bidangFilter, setBidangFilter] = useState<string>("ALL");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [validityFilter, setValidityFilter] = useState<string>("VALID");
  const [viewMode, setViewMode] = useState<"hook" | "detail">("hook");
  const [selectedDetailCat, setSelectedDetailCat] = useState<string>(categories[0] || "");
  const [selectedDetailBidang, setSelectedDetailBidang] = useState<string>("ALL");

  // Modal + Cross-filter state
  const [modal, setModal] = useState<ModalState>(null);
  const [modalCrossBidang, setModalCrossBidang] = useState<string | null>(null);
  const [modalCrossDim, setModalCrossDim] = useState<string | null>(null);

  const validCount = useMemo(
    () => rows.filter((r) => r.Status_Validitas === "Valid").length,
    [rows]
  );
  const invalidCount = rows.length - validCount;

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (validityFilter === "VALID" && r.Status_Validitas !== "Valid") return false;
      if (validityFilter === "INVALID" && r.Status_Validitas !== "Tidak Valid") return false;
      if (bidangFilter !== "ALL" && r.Bidang !== bidangFilter) return false;
      if (genderFilter !== "ALL" && r.Jenis_Kelamin !== genderFilter) return false;
      return true;
    });
  }, [rows, validityFilter, bidangFilter, genderFilter]);

  const dimStats = useMemo(() => {
    return categories.map((catKey) => {
      const col = DIMENSION_COLUMNS[catKey];
      const meta = config.category_metadata[catKey] || { label: catKey, short: catKey, icon: "📁", desc: "" };
      return {
        catKey,
        short: meta.short,
        label: meta.label,
        icon: meta.icon,
        score: meanOf(filtered, col),
      };
    });
  }, [categories, config, filtered]);

  const subStats = useMemo(() => {
    return Object.entries(SUBDIMENSION_COLUMNS).map(([subKey, col]) => {
      const score = meanOf(filtered, col);
      const lbl = config.subdimension_labels[subKey] || { en: subKey, id: subKey };
      const st = getSubdimensionStatus(subKey, score, config);
      return { subKey, col, score, en: lbl.en, id: lbl.id, ...st };
    });
  }, [filtered, config]);

  const topDim = useMemo(
    () => dimStats.reduce((a, b) => (b.score > a.score ? b : a), dimStats[0] || { catKey: "", short: "-", icon: "📁", score: 0 }),
    [dimStats]
  );
  const lowDim = useMemo(
    () => dimStats.reduce((a, b) => (b.score < a.score ? b : a), dimStats[0] || { catKey: "", short: "-", icon: "📁", score: 0 }),
    [dimStats]
  );

  const favSubs = useMemo(() => subStats.filter((s) => s.polarity === "Favorable"), [subStats]);
  const unfavSubs = useMemo(() => subStats.filter((s) => s.polarity === "Unfavorable"), [subStats]);

  const topFav = useMemo(
    () => favSubs.reduce((a, b) => (b.score > a.score ? b : a), favSubs[0]),
    [favSubs]
  );
  const lowFav = useMemo(
    () => favSubs.reduce((a, b) => (b.score < a.score ? b : a), favSubs[0]),
    [favSubs]
  );
  const topUnfav = useMemo(
    () => unfavSubs.reduce((a, b) => (b.score > a.score ? b : a), unfavSubs[0]),
    [unfavSubs]
  );

  const bidangDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of filtered) {
      const b = String(r.Bidang || "Lainnya");
      map[b] = (map[b] || 0) + 1;
    }
    return Object.entries(map).map(([name, value]) => ({
      name,
      value,
      color: BIDANG_COLOR_MAP[name] || "#3b82f6",
    }));
  }, [filtered]);

  const topDimPerBidang = useMemo(() => {
    const bidangList = Array.from(new Set(filtered.map((r) => String(r.Bidang || "")).filter(Boolean)));
    return bidangList.map((b) => {
      const bRows = filtered.filter((r) => r.Bidang === b);
      let bestCat = categories[0];
      let bestScore = -1;
      for (const c of categories) {
        const sc = meanOf(bRows, DIMENSION_COLUMNS[c]);
        if (sc > bestScore) {
          bestScore = sc;
          bestCat = c;
        }
      }
      const meta = config.category_metadata[bestCat] || { short: bestCat, icon: "📁", label: bestCat };
      return {
        bidang: b,
        dimKey: bestCat,
        dimShort: meta.short,
        dimIcon: meta.icon,
        score: bestScore,
        count: bRows.length,
        color: BIDANG_COLOR_MAP[b] || "#3b82f6",
      };
    });
  }, [filtered, categories, config]);

  const exportCsv = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap_Psikososial_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Psikososial");
    XLSX.writeFile(wb, `Rekap_Psikososial_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const openModal = (m: ModalState) => {
    setModal(m);
    setModalCrossBidang(null);
    setModalCrossDim(null);
  };

  const detailScopeRows = useMemo(() => {
    if (selectedDetailBidang === "ALL") return filtered;
    return filtered.filter((r) => r.Bidang === selectedDetailBidang);
  }, [filtered, selectedDetailBidang]);

  const detailSubItems = useMemo(() => {
    const subs = SUBDIMENSIONS_BY_CATEGORY[selectedDetailCat] || [];
    return subs.map((s) => {
      const score = meanOf(detailScopeRows, SUBDIMENSION_COLUMNS[s]);
      const lbl = config.subdimension_labels[s] || { en: s, id: s };
      const st = getSubdimensionStatus(s, score, config);
      return { name: `${lbl.en} (${lbl.id})`, score, ...st };
    });
  }, [selectedDetailCat, detailScopeRows, config]);

  return (
    <div className="space-y-5">
      <div className="hero-banner text-white rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">📊 Dashboard Analisis Psikologi Kerja</h1>
          <p className="text-slate-200 text-xs">
            Visualisasi rekapitulasi skor per bidang kerja, 8 dimensi psikososial, dan 36 sub-dimensi.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
        >
          🔄 Segarkan Data
        </button>
      </div>

      <div className="text-xs text-slate-600">
        <b>Sumber Data:</b> <code className="bg-slate-200 px-1.5 py-0.5 rounded">{source}</code> | Total:{" "}
        <b>{rows.length} Responden</b> (🟢 Valid: <b>{validCount}</b>, 🔴 Tidak Valid:{" "}
        <b>{invalidCount}</b>)
      </div>

      {/* FILTER BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
            Filter Bidang
          </label>
          <select
            value={bidangFilter}
            onChange={(e) => setBidangFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="ALL">Semua Bidang</option>
            {BIDANG_OPTIONS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
            Filter Jenis Kelamin
          </label>
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="ALL">Semua Jenis Kelamin</option>
            <option value="Laki-laki">Laki-laki</option>
            <option value="Perempuan">Perempuan</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
            Filter Validitas
          </label>
          <select
            value={validityFilter}
            onChange={(e) => setValidityFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
          >
            <option value="VALID">Hanya Data Valid (Default)</option>
            <option value="ALL">Semua Data</option>
            <option value="INVALID">Hanya Data Tidak Valid</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          ⚠️ Tidak ada data yang sesuai dengan filter yang dipilih.
        </div>
      ) : (
        <>
          {/* MODE SWITCHER */}
          <div className="flex gap-2">
            <button
              onClick={() => setViewMode("hook")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                viewMode === "hook"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white border border-slate-300 text-slate-700"
              }`}
            >
              🪝 Halaman Hook (Ringkasan & Pop-Up Card)
            </button>
            <button
              onClick={() => setViewMode("detail")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                viewMode === "detail"
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white border border-slate-300 text-slate-700"
              }`}
            >
              📊 Halaman Detail (Seluruh Grafik & Tabel)
            </button>
          </div>

          {viewMode === "hook" ? (
            <div className="space-y-6">
              {/* 5 EXECUTIVE HIGHLIGHT CARDS */}
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3">
                  🏆 Highlight Faktor Psikososial Kerja
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-2">
                        📊 Dimensi Tertinggi
                      </span>
                      <div className="text-2xl font-extrabold text-slate-900">
                        {topDim.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                      </div>
                      <div className="text-xs font-bold text-blue-900 mt-1">
                        {topDim.icon} {topDim.short}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Kategori: <b>{getScoreLevel(topDim.score)}</b>
                      </div>
                    </div>
                    <button
                      onClick={() => openModal({ type: "dim", dimKey: topDim.catKey })}
                      className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                    >
                      🔍 Analitik
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 mb-2">
                        📉 Dimensi Terendah
                      </span>
                      <div className="text-2xl font-extrabold text-slate-900">
                        {lowDim.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                      </div>
                      <div className="text-xs font-bold text-blue-900 mt-1">
                        {lowDim.icon} {lowDim.short}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Kategori: <b>{getScoreLevel(lowDim.score)}</b>
                      </div>
                    </div>
                    <button
                      onClick={() => openModal({ type: "dim", dimKey: lowDim.catKey })}
                      className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                    >
                      🔍 Analitik
                    </button>
                  </div>

                  {topFav && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-2">
                          🟢 Kekuatan Utama
                        </span>
                        <div className="text-2xl font-extrabold text-slate-900">
                          {topFav.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-1">{topFav.en}</div>
                        <div className="text-[11px] text-slate-500">({topFav.id})</div>
                      </div>
                      <button
                        onClick={() => openModal({ type: "sub", subKey: topFav.subKey })}
                        className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                      >
                        🔍 Analitik
                      </button>
                    </div>
                  )}

                  {topUnfav && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200 mb-2">
                          🔴 Titik Kritis Beban
                        </span>
                        <div className="text-2xl font-extrabold text-slate-900">
                          {topUnfav.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-1">{topUnfav.en}</div>
                        <div className="text-[11px] text-slate-500">({topUnfav.id})</div>
                      </div>
                      <button
                        onClick={() => openModal({ type: "sub", subKey: topUnfav.subKey })}
                        className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                      >
                        ⚠️ Analitik
                      </button>
                    </div>
                  )}

                  {lowFav && (
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 mb-2">
                          🟡 Defisit Dukungan
                        </span>
                        <div className="text-2xl font-extrabold text-slate-900">
                          {lowFav.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                        </div>
                        <div className="text-xs font-bold text-slate-900 mt-1">{lowFav.en}</div>
                        <div className="text-[11px] text-slate-500">({lowFav.id})</div>
                      </div>
                      <button
                        onClick={() => openModal({ type: "sub", subKey: lowFav.subKey })}
                        className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                      >
                        🔍 Analitik
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* ALL 36 SUBDIMENSION CARDS GROUPED BY 8 DIMENSIONS */}
              <div className="space-y-4">
                <h3 className="text-base font-bold text-slate-900">
                  🗂️ Semua Skor Sub-Dimensi Berdasarkan Dimensi Utama
                </h3>
                {categories.map((catKey) => {
                  const meta = config.category_metadata[catKey] || { label: catKey, icon: "📁", short: catKey };
                  const dimAvg = meanOf(filtered, DIMENSION_COLUMNS[catKey]);
                  const subs = SUBDIMENSIONS_BY_CATEGORY[catKey] || [];
                  return (
                    <details
                      key={catKey}
                      open
                      className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm"
                    >
                      <summary className="cursor-pointer font-bold text-sm text-slate-900 flex justify-between items-center">
                        <span>
                          {meta.icon} {meta.label} — Rata-Rata: <b>{dimAvg.toFixed(1)}/100</b> ({subs.length} Sub-Dimensi)
                        </span>
                      </summary>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
                        {subs.map((sKey) => {
                          const item = subStats.find((x) => x.subKey === sKey);
                          if (!item) return null;
                          return (
                            <div
                              key={sKey}
                              className="border border-slate-200 rounded-xl p-3.5 flex flex-col justify-between bg-slate-50/40"
                            >
                              <div>
                                <div className="flex justify-between items-center mb-1.5">
                                  <span
                                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                      item.polarity === "Favorable"
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "bg-red-50 text-red-700 border border-red-200"
                                    }`}
                                  >
                                    {item.polarity === "Favorable" ? "🟢 Favorable" : "🔴 Unfavorable"}
                                  </span>
                                  <span className="text-[11px] font-bold" style={{ color: item.color }}>
                                    {item.level}
                                  </span>
                                </div>
                                <div className="text-xl font-extrabold text-slate-900">
                                  {item.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                                </div>
                                <div className="text-xs font-bold text-slate-800 mt-1">{item.en}</div>
                                <div className="text-[11px] text-slate-500">({item.id})</div>
                                <div className="text-[11px] text-slate-600 mt-1">{item.statusText}</div>
                              </div>
                              <button
                                onClick={() => openModal({ type: "sub", subKey: sKey })}
                                className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold"
                              >
                                {item.polarity === "Favorable" ? "🔍 Analitik" : "⚠️ Analitik"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  );
                })}
              </div>

              {/* TOP DIMENSION PER BIDANG */}
              <div>
                <h3 className="text-base font-bold text-slate-900 mb-3">
                  🏢 Dimensi Tertinggi Berdasarkan Bidang Kerja
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {topDimPerBidang.map((b) => (
                    <div
                      key={b.bidang}
                      className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between"
                    >
                      <div>
                        <span
                          className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold mb-2"
                          style={{
                            backgroundColor: `${b.color}18`,
                            color: b.color,
                            border: `1px solid ${b.color}55`,
                          }}
                        >
                          🏢 {b.bidang}
                        </span>
                        <div className="text-2xl font-extrabold text-slate-900">
                          {b.score.toFixed(1)} <span className="text-xs text-slate-400">/100</span>
                        </div>
                        <div className="text-xs font-bold text-blue-900 mt-1">
                          {b.dimIcon} {b.dimShort}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Kategori: <b>{getScoreLevel(b.score)}</b> ({b.count} Resp.)
                        </div>
                      </div>
                      <button
                        onClick={() => openModal({ type: "bidang", bidang: b.bidang, dimKey: b.dimKey })}
                        className="mt-3 w-full py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                      >
                        🔍 Analitik Bidang
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* DETAIL VIEW */
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5">
                  <h3 className="font-bold text-sm text-slate-900 mb-3">
                    📊 Profil Rata-Rata 8 Dimensi Psikososial ({filtered.length} Responden)
                  </h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dimStats} margin={{ top: 10, right: 10, left: -15, bottom: 35 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="short" tick={{ fontSize: 10 }} angle={-20} textAnchor="end" interval={0} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="score" fill="#0d9488" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5">
                  <h3 className="font-bold text-sm text-slate-900 mb-3">
                    🍩 Distribusi Responden per Bidang
                  </h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={bidangDistribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={95}
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {bidangDistribution.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* HORIZONTAL SUBDIMENSION CHART */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <h3 className="font-bold text-sm text-slate-900">
                  🔬 Visualisasi Horizontal Barchart per Sub-Dimensi
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={selectedDetailBidang}
                    onChange={(e) => setSelectedDetailBidang(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    <option value="ALL">Semua Bidang (Rata-rata Keseluruhan)</option>
                    {BIDANG_OPTIONS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                  <select
                    value={selectedDetailCat}
                    onChange={(e) => setSelectedDetailCat(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {config.category_metadata[c]?.icon} {config.category_metadata[c]?.label || c}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ height: Math.max(280, detailSubItems.length * 52) }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={detailSubItems}
                      layout="vertical"
                      margin={{ top: 10, right: 30, left: 20, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={220} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <ReferenceLine x={33.33} stroke="#334155" strokeWidth={2} />
                      <ReferenceLine x={66.67} stroke="#334155" strokeWidth={2} />
                      <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                        {detailSubItems.map((it) => (
                          <Cell
                            key={it.name}
                            fill={
                              it.polarity === "Favorable"
                                ? "rgba(34, 197, 94, 0.55)"
                                : "rgba(239, 68, 68, 0.55)"
                            }
                            stroke="#334155"
                            strokeWidth={1.5}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* TABLE & EXPORT */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h3 className="font-bold text-sm text-slate-900">📑 Rekapitulasi Data Responden</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={exportCsv}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold"
                    >
                      📥 Unduh .CSV
                    </button>
                    <button
                      onClick={exportXlsx}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      📥 Unduh .XLSX
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-xl">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 sticky top-0 text-slate-700">
                      <tr>
                        {["ID_Responden", "Status_Validitas", "Bidang", "Nama_Inisial", "Jenis_Kelamin", "Rentang_Usia", "Skor_Rata_Rata_Total"].map((h) => (
                          <th key={h} className="px-3 py-2 font-bold whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered.map((r, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="px-3 py-2">{String(r.ID_Responden || "-")}</td>
                          <td className="px-3 py-2">{String(r.Status_Validitas || "-")}</td>
                          <td className="px-3 py-2">{String(r.Bidang || "-")}</td>
                          <td className="px-3 py-2">{String(r.Nama_Inisial || "-")}</td>
                          <td className="px-3 py-2">{String(r.Jenis_Kelamin || "-")}</td>
                          <td className="px-3 py-2">{String(r.Rentang_Usia || "-")}</td>
                          <td className="px-3 py-2 font-bold">{String(r.Skor_Rata_Rata_Total ?? "-")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* INTERACTIVE CROSS-FILTER DETAIL MODAL */}
      {modal && (() => {
        const isBidangModal = modal.type === "bidang";
        const targetCol =
          modal.type === "dim"
            ? DIMENSION_COLUMNS[modal.dimKey]
            : modal.type === "sub"
            ? SUBDIMENSION_COLUMNS[modal.subKey]
            : "";

        const bidangBarData = !isBidangModal
          ? Array.from(new Set(filtered.map((r) => String(r.Bidang || "")).filter(Boolean))).map(
              (b) => ({
                name: b,
                score: meanOf(filtered.filter((r) => r.Bidang === b), targetCol),
                color: BIDANG_COLOR_MAP[b] || "#3b82f6",
              })
            )
          : [];

        const activeRows = isBidangModal
          ? filtered.filter((r) => r.Bidang === modal.bidang)
          : modalCrossBidang
          ? filtered.filter((r) => r.Bidang === modalCrossBidang)
          : filtered;

        const activeDimKey =
          modal.type === "bidang"
            ? modalCrossDim || modal.dimKey
            : modal.type === "dim"
            ? modal.dimKey
            : null;

        const bidangDimData = isBidangModal
          ? categories.map((ck) => ({
              catKey: ck,
              name: config.category_metadata[ck]?.short || ck,
              score: meanOf(activeRows, DIMENSION_COLUMNS[ck]),
              color:
                ck === activeDimKey
                  ? BIDANG_COLOR_MAP[modal.bidang] || "#3b82f6"
                  : "#cbd5e1",
            }))
          : [];

        const modalSubRows = activeDimKey
          ? (SUBDIMENSIONS_BY_CATEGORY[activeDimKey] || []).map((s) => {
              const sc = meanOf(activeRows, SUBDIMENSION_COLUMNS[s]);
              const lbl = config.subdimension_labels[s] || { en: s, id: s };
              const st = getSubdimensionStatus(s, sc, config);
              return { name: `${lbl.en} (${lbl.id})`, score: sc, ...st };
            })
          : [];

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {modal.type === "dim"
                      ? `📊 Detail Dimensi: ${config.category_metadata[modal.dimKey]?.label || modal.dimKey}`
                      : modal.type === "sub"
                      ? `🔬 Detail Sub-Dimensi: ${config.subdimension_labels[modal.subKey]?.en || modal.subKey}`
                      : `🏢 Profil Bidang: ${modal.bidang}`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    💡 <b>Cross-Filter Interaktif:</b> Klik salah satu bar pada grafik di bawah untuk memfilter analitik detailnya.
                  </p>
                </div>
                <button
                  onClick={() => setModal(null)}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                >
                  ✕ Tutup
                </button>
              </div>

              {(modalCrossBidang || modalCrossDim) && (
                <div className="flex justify-between items-center p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <span>
                    🔎 <b>Filter Aktif:</b>{" "}
                    {modalCrossBidang
                      ? `Bidang ${modalCrossBidang} (${activeRows.length} responden)`
                      : `Dimensi ${config.category_metadata[modalCrossDim || ""]?.label}`}
                  </span>
                  <button
                    onClick={() => {
                      setModalCrossBidang(null);
                      setModalCrossDim(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold"
                  >
                    Reset Filter
                  </button>
                </div>
              )}

              {/* CLICKABLE BAR CHART */}
              <div className="h-64 border border-slate-200 rounded-xl p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={isBidangModal ? bidangDimData : bidangBarData}
                    margin={{ top: 10, right: 15, left: -10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" interval={0} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="score"
                      radius={[6, 6, 0, 0]}
                      className="cursor-pointer"
                      onClick={(barData) => {
                        if (isBidangModal && barData?.catKey) {
                          setModalCrossDim(barData.catKey === modalCrossDim ? null : barData.catKey);
                        } else if (!isBidangModal && barData?.name) {
                          setModalCrossBidang(barData.name === modalCrossBidang ? null : barData.name);
                        }
                      }}
                    >
                      {(isBidangModal ? bidangDimData : bidangBarData).map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* FILTERED DETAIL CONTENT */}
              {modalSubRows.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-bold text-sm text-slate-800">
                    Rincian Sub-Dimensi ({modalCrossBidang ? `Bidang ${modalCrossBidang}` : isBidangModal ? modal.bidang : "Semua Bidang"})
                  </h4>
                  <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-3 py-2 text-left">Sub-Dimensi</th>
                        <th className="px-3 py-2 text-center">Sifat</th>
                        <th className="px-3 py-2 text-center">Skor</th>
                        <th className="px-3 py-2 text-left">Status Risiko</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modalSubRows.map((sr) => (
                        <tr key={sr.name}>
                          <td className="px-3 py-2 font-medium">{sr.name}</td>
                          <td className="px-3 py-2 text-center">{sr.polarity}</td>
                          <td className="px-3 py-2 text-center font-bold">{sr.score.toFixed(1)}</td>
                          <td className="px-3 py-2">{sr.statusText}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {modal.type === "sub" && (() => {
                const sc = meanOf(activeRows, SUBDIMENSION_COLUMNS[modal.subKey]);
                const st = getSubdimensionStatus(modal.subKey, sc, config);
                const samePolarity = Object.entries(SUBDIMENSION_COLUMNS)
                  .filter(([k]) => (config.subdimension_polarity[k] || "Favorable") === st.polarity)
                  .map(([k, col]) => ({
                    k,
                    name: `${config.subdimension_labels[k]?.en || k} (${config.subdimension_labels[k]?.id || k})`,
                    score: meanOf(activeRows, col),
                  }))
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 5);
                return (
                  <div className="space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Skor Rata-Rata</div>
                        <div className="text-xl font-bold">{sc.toFixed(1)} / 100</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Status Evaluasi</div>
                        <div className="text-sm font-bold mt-1">{st.statusText}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-[11px] text-slate-500">Basis Responden</div>
                        <div className="text-xl font-bold">{activeRows.length} Orang</div>
                      </div>
                    </div>
                    <h4 className="font-bold text-sm text-slate-800">
                      Top 5 Aspek {st.polarity} ({modalCrossBidang ? `Bidang ${modalCrossBidang}` : "Semua Bidang"})
                    </h4>
                    <table className="w-full text-xs border border-slate-200">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="px-3 py-2 text-left">Sub-Dimensi</th>
                          <th className="px-3 py-2 text-center">Skor</th>
                          <th className="px-3 py-2 text-center">Kategori</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {samePolarity.map((p) => (
                          <tr key={p.k}>
                            <td className="px-3 py-2">{p.name}</td>
                            <td className="px-3 py-2 text-center font-bold">{p.score.toFixed(1)}</td>
                            <td className="px-3 py-2 text-center">{getScoreLevel(p.score)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

