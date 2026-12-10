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
  Legend,
  CartesianGrid,
} from "recharts";
import * as XLSX from "xlsx";
import type { DataRow } from "@/lib/types";
import {
  BIDANG_OPTIONS,
  BIDANG_COLOR_MAP,
  DASS42_SUBSCALE_COLUMNS,
  DASS42_SEVERITY_ORDER,
  SEVERITY_COLOR_MAP,
  getDass42Severity,
} from "@/lib/scoring";

interface Props {
  rows: DataRow[];
  source: string;
  onRefresh: () => void;
}

function meanOf(rows: DataRow[], col: string): number {
  const vals = rows.map((r) => Number(r[col])).filter((n) => !Number.isNaN(n));
  if (vals.length === 0) return 0;
  return Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10;
}

const SUBSCALES = [
  { key: "Depresi", icon: "🌧️", accent: "#3b82f6", tagBg: "bg-blue-50 text-blue-700 border-blue-200" },
  { key: "Kecemasan", icon: "⚡", accent: "#f59e0b", tagBg: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "Stress", icon: "🔥", accent: "#ef4444", tagBg: "bg-red-50 text-red-700 border-red-200" },
] as const;

export default function Dass42Dashboard({ rows, source, onRefresh }: Props) {
  const [bidangFilter, setBidangFilter] = useState<string>("ALL");
  const [genderFilter, setGenderFilter] = useState<string>("ALL");
  const [modalSubscale, setModalSubscale] = useState<string | null>(null);
  const [modalCrossGender, setModalCrossGender] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (bidangFilter !== "ALL" && r.Bidang !== bidangFilter) return false;
      if (genderFilter !== "ALL" && r.Jenis_Kelamin !== genderFilter) return false;
      return true;
    });
  }, [rows, bidangFilter, genderFilter]);

  const avgDep = meanOf(filtered, "Skor_DASS42_Depresi");
  const avgAnx = meanOf(filtered, "Skor_DASS42_Kecemasan");
  const avgStr = meanOf(filtered, "Skor_DASS42_Stress");

  const orderedBidang = useMemo(() => {
    const present = Array.from(new Set(filtered.map((r) => String(r.Bidang || "")).filter(Boolean)));
    const known = BIDANG_OPTIONS.filter((b) => present.includes(b));
    const extra = present.filter((b) => !known.includes(b));
    return [...known, ...extra];
  }, [filtered]);

  const exportCsv = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap_DASS42_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(filtered);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "DASS42");
    XLSX.writeFile(wb, `Rekap_DASS42_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const genderChartData = useMemo(() => {
    return SUBSCALES.map((s) => ({
      subscale: s.key,
      "Laki-laki": meanOf(filtered.filter((r) => r.Jenis_Kelamin === "Laki-laki"), DASS42_SUBSCALE_COLUMNS[s.key]),
      Perempuan: meanOf(filtered.filter((r) => r.Jenis_Kelamin === "Perempuan"), DASS42_SUBSCALE_COLUMNS[s.key]),
    }));
  }, [filtered]);

  return (
    <div className="space-y-5">
      <div className="hero-banner-dass text-white rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">🌿 Dashboard Analisis Kesehatan Mental (DASS-42)</h1>
          <p className="text-indigo-100 text-xs">
            Pemetaan tingkat Depresi, Kecemasan, dan Stress berdasarkan penjumlahan skor 42 item (0–42 per subskala).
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
        <b>Sumber Data DASS-42:</b> <code className="bg-slate-200 px-1.5 py-0.5 rounded">{source}</code> | Total:{" "}
        <b>{rows.length} Responden</b>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filter Bidang</label>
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
          <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Filter Jenis Kelamin</label>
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
      </div>

      {filtered.length === 0 ? (
        <div className="p-6 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          ⚠️ Tidak ada data DASS-42 yang sesuai dengan filter.
        </div>
      ) : (
        <>
          {/* 4 METRIC CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase text-slate-500">👥 Total Responden</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">{filtered.length}</div>
              <div className="text-xs text-slate-400">Responden terfilter</div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-blue-500 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase text-slate-500">🌧️ Rata-Rata Depresi</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {avgDep} <span className="text-sm text-slate-400">/42</span>
              </div>
              <div className="text-xs text-slate-600">
                Kategori: <b>{getDass42Severity("Depresi", avgDep)}</b>
              </div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase text-slate-500">⚡ Rata-Rata Kecemasan</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {avgAnx} <span className="text-sm text-slate-400">/42</span>
              </div>
              <div className="text-xs text-slate-600">
                Kategori: <b>{getDass42Severity("Kecemasan", avgAnx)}</b>
              </div>
            </div>
            <div className="bg-white border border-slate-200 border-l-4 border-l-red-500 rounded-2xl p-4">
              <div className="text-xs font-bold uppercase text-slate-500">🔥 Rata-Rata Stress</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {avgStr} <span className="text-sm text-slate-400">/42</span>
              </div>
              <div className="text-xs text-slate-600">
                Kategori: <b>{getDass42Severity("Stress", avgStr)}</b>
              </div>
            </div>
          </div>

          {/* 3 PIE CHARTS */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-bold text-sm text-slate-900 mb-3">
              🎯 Distribusi Tingkat Keparahan per Subskala DASS-42
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SUBSCALES.map((s) => {
                const sevCol = `Tingkat_${s.key}`;
                const data = DASS42_SEVERITY_ORDER.map((lvl) => ({
                  name: lvl,
                  value: filtered.filter((r) => r[sevCol] === lvl).length,
                  color: SEVERITY_COLOR_MAP[lvl],
                })).filter((d) => d.value > 0);

                return (
                  <div key={s.key} className="text-center">
                    <div className="font-bold text-xs text-slate-700 mb-1">
                      {s.icon} {s.key}
                    </div>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={data}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={45}
                            outerRadius={78}
                            label={({ value }) => `${value}`}
                          >
                            {data.map((e) => (
                              <Cell key={e.name} fill={e.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CARD 1: HIGHEST PER GENDER WITH DETAIL MODAL */}
          <div>
            <h3 className="font-bold text-base text-slate-900 mb-2">
              🚻 Tingkat Tertinggi Depresi, Kecemasan, & Stress Berdasarkan Jenis Kelamin
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SUBSCALES.map((s) => {
                const col = DASS42_SUBSCALE_COLUMNS[s.key];
                const maleAvg = meanOf(filtered.filter((r) => r.Jenis_Kelamin === "Laki-laki"), col);
                const femAvg = meanOf(filtered.filter((r) => r.Jenis_Kelamin === "Perempuan"), col);
                const hiG = maleAvg >= femAvg ? "Laki-laki" : "Perempuan";
                const hiV = Math.max(maleAvg, femAvg);
                const otherG = hiG === "Laki-laki" ? "Perempuan" : "Laki-laki";
                const otherV = Math.min(maleAvg, femAvg);
                return (
                  <div
                    key={s.key}
                    className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border mb-2 ${s.tagBg}`}>
                        {s.icon} {s.key} Tertinggi
                      </span>
                      <div className="text-xl font-extrabold text-slate-900">{hiG}</div>
                      <div className="text-lg font-bold mt-0.5" style={{ color: s.accent }}>
                        {hiV.toFixed(1)}{" "}
                        <span className="text-xs text-slate-500">
                          /42 ({getDass42Severity(s.key, hiV)})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Dibanding {otherG}: <b>{otherV.toFixed(1)}</b>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setModalSubscale(s.key);
                        setModalCrossGender(null);
                      }}
                      className="mt-4 w-full py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold"
                    >
                      🔍 Analisis Detail
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CARD 2: ELEMENT VALUES PER BIDANG */}
          <div>
            <h3 className="font-bold text-base text-slate-900 mb-2">
              🏢 Nilai Masing-Masing Elemen DASS-42 per Bidang Kerja
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SUBSCALES.map((s) => {
                const col = DASS42_SUBSCALE_COLUMNS[s.key];
                return (
                  <div key={s.key} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                    <div className="pb-2 border-b border-slate-100">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold border mb-1 ${s.tagBg}`}>
                        {s.icon} Elemen {s.key}
                      </span>
                      <div className="text-sm font-bold text-slate-900">Skor {s.key} per Bidang (0–42)</div>
                    </div>
                    {orderedBidang.map((b) => {
                      const bAvg = meanOf(filtered.filter((r) => r.Bidang === b), col);
                      const sev = getDass42Severity(s.key, bAvg);
                      const sevCol = SEVERITY_COLOR_MAP[sev] || "#64748b";
                      const bCol = BIDANG_COLOR_MAP[b] || s.accent;
                      const pct = Math.min(Math.max((bAvg / 42) * 100, 0), 100);
                      return (
                        <div key={b}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                              <span
                                className="inline-block w-2 h-2 rounded-full"
                                style={{ backgroundColor: bCol }}
                              />
                              {b}
                            </span>
                            <span className="font-bold text-slate-900">
                              {bAvg.toFixed(1)}{" "}
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded-full ml-1"
                                style={{ backgroundColor: `${sevCol}20`, color: sevCol }}
                              >
                                {sev}
                              </span>
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="h-1.5 rounded-full"
                              style={{ width: `${pct}%`, backgroundColor: bCol }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* GENDER COMPARISON BAR CHART */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h3 className="font-bold text-sm text-slate-900 mb-3">
              🚻 Perbandingan Skor DASS-42 Berdasarkan Jenis Kelamin
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={genderChartData} margin={{ top: 10, right: 15, left: -10, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="subscale" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 42]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Laki-laki" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Perempuan" fill="#ec4899" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* TABLE & EXPORT */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900">📑 Rekapitulasi Data Responden DASS-42</h3>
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
                    {[
                      "ID_Responden",
                      "Bidang",
                      "Nama_Inisial",
                      "Jenis_Kelamin",
                      "Skor_DASS42_Depresi",
                      "Tingkat_Depresi",
                      "Skor_DASS42_Kecemasan",
                      "Tingkat_Kecemasan",
                      "Skor_DASS42_Stress",
                      "Tingkat_Stress",
                    ].map((h) => (
                      <th key={h} className="px-3 py-2 font-bold whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="px-3 py-2">{String(r.ID_Responden || "-")}</td>
                      <td className="px-3 py-2">{String(r.Bidang || "-")}</td>
                      <td className="px-3 py-2">{String(r.Nama_Inisial || "-")}</td>
                      <td className="px-3 py-2">{String(r.Jenis_Kelamin || "-")}</td>
                      <td className="px-3 py-2 font-bold">{String(r.Skor_DASS42_Depresi ?? 0)}</td>
                      <td className="px-3 py-2">{String(r.Tingkat_Depresi || "-")}</td>
                      <td className="px-3 py-2 font-bold">{String(r.Skor_DASS42_Kecemasan ?? 0)}</td>
                      <td className="px-3 py-2">{String(r.Tingkat_Kecemasan || "-")}</td>
                      <td className="px-3 py-2 font-bold">{String(r.Skor_DASS42_Stress ?? 0)}</td>
                      <td className="px-3 py-2">{String(r.Tingkat_Stress || "-")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* GENDER DETAIL MODAL WITH CLICK-BAR CROSS-FILTER */}
      {modalSubscale && (() => {
        const scoreCol = DASS42_SUBSCALE_COLUMNS[modalSubscale];
        const sevCol = `Tingkat_${modalSubscale}`;
        const genders = ["Laki-laki", "Perempuan"];
        const gBarData = genders.map((g) => ({
          name: g,
          score: meanOf(filtered.filter((r) => r.Jenis_Kelamin === g), scoreCol),
          color: g === "Laki-laki" ? "#3b82f6" : "#ec4899",
        }));

        const activeRows = modalCrossGender
          ? filtered.filter((r) => r.Jenis_Kelamin === modalCrossGender)
          : filtered;

        const sevPieData = DASS42_SEVERITY_ORDER.map((lvl) => ({
          name: lvl,
          value: activeRows.filter((r) => r[sevCol] === lvl).length,
          color: SEVERITY_COLOR_MAP[lvl],
        })).filter((d) => d.value > 0);

        const bidangData = orderedBidang.map((b) => ({
          name: b,
          score: meanOf(activeRows.filter((r) => r.Bidang === b), scoreCol),
          color: BIDANG_COLOR_MAP[b] || "#3b82f6",
        }));

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    🚻 Analisis Detail {modalSubscale} Berdasarkan Jenis Kelamin
                  </h3>
                  <p className="text-xs text-slate-500">
                    💡 <b>Cross-Filter Interaktif:</b> Klik bar Laki-laki atau Perempuan untuk memfilter pie chart dan grafik bidang di bawahnya.
                  </p>
                </div>
                <button
                  onClick={() => setModalSubscale(null)}
                  className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold"
                >
                  ✕ Tutup
                </button>
              </div>

              {modalCrossGender && (
                <div className="flex justify-between items-center p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
                  <span>
                    🔎 <b>Filter Aktif:</b> Khusus <b>{modalCrossGender}</b> ({activeRows.length} responden)
                  </span>
                  <button
                    onClick={() => setModalCrossGender(null)}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold"
                  >
                    Reset Filter
                  </button>
                </div>
              )}

              <div className="h-56 border border-slate-200 rounded-xl p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 42]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar
                      dataKey="score"
                      radius={[6, 6, 0, 0]}
                      className="cursor-pointer"
                      onClick={(d) => {
                        if (d?.name) setModalCrossGender(d.name === modalCrossGender ? null : d.name);
                      }}
                    >
                      {gBarData.map((e) => (
                        <Cell key={e.name} fill={e.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="font-bold text-xs text-slate-700 mb-2">
                    🎯 Distribusi Keparahan ({modalCrossGender || "Semua Gender"})
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={sevPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={40} outerRadius={72}>
                          {sevPieData.map((e) => (
                            <Cell key={e.name} fill={e.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="font-bold text-xs text-slate-700 mb-2">
                    🏢 Skor {modalSubscale} per Bidang ({modalCrossGender || "Semua Gender"})
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={bidangData} margin={{ bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-15} textAnchor="end" interval={0} />
                        <YAxis domain={[0, 42]} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                          {bidangData.map((e) => (
                            <Cell key={e.name} fill={e.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

