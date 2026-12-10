"use client";

import React, { useState } from "react";
import type { Polarity, SurveyConfig, SurveyQuestion } from "@/lib/types";
import { SUBDIMENSIONS_BY_CATEGORY } from "@/lib/scoring";

interface Props {
  config: SurveyConfig;
  configSource: string;
  onConfigUpdated: (newCfg: SurveyConfig, source?: string) => void;
}

export default function AdminQuestionEditor({ config, configSource, onConfigUpdated }: Props) {
  const [tab, setTab] = useState<"q" | "dim" | "sub" | "opts" | "reset">("q");
  const categories = Object.keys(config.survey_questions);
  const responseCodes = [...Object.keys(config.scoring_map), "5M"];

  const [selectedCat, setSelectedCat] = useState(categories[0] || "");
  const [draftConfig, setDraftConfig] = useState<SurveyConfig>(() => structuredClone(config));
  const [selectedRespCode, setSelectedRespCode] = useState(responseCodes[0] || "1");
  const [confirmReset, setConfirmReset] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const persistConfig = async (cfgToSave: SurveyConfig, okText: string) => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: cfgToSave }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: "err", text: data.error || "Gagal menyimpan konfigurasi." });
      } else {
        setDraftConfig(structuredClone(data.config));
        onConfigUpdated(data.config);
        setStatusMsg({
          type: "ok",
          text: `${okText} ${data.gsheetSaved ? "(Tersinkronisasi ke Google Sheets)" : "(Tersimpan lokal)"}`,
        });
      }
    } catch {
      setStatusMsg({ type: "err", text: "Kesalahan jaringan saat menyimpan." });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/config", { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.config) {
        setDraftConfig(structuredClone(data.config));
        onConfigUpdated(data.config, "Default Bawaan");
        setConfirmReset(false);
        setStatusMsg({ type: "ok", text: "✅ Konfigurasi berhasil dikembalikan ke default bawaan." });
      }
    } catch {
      setStatusMsg({ type: "err", text: "Gagal mereset konfigurasi." });
    } finally {
      setSaving(false);
    }
  };

  const catQuestions = draftConfig.survey_questions[selectedCat] || [];
  const catSubs = SUBDIMENSIONS_BY_CATEGORY[selectedCat] || [];

  const updateQuestion = (idx: number, patch: Partial<SurveyQuestion>) => {
    const next = structuredClone(draftConfig);
    next.survey_questions[selectedCat][idx] = { ...next.survey_questions[selectedCat][idx], ...patch };
    setDraftConfig(next);
  };

  const addQuestion = () => {
    const next = structuredClone(draftConfig);
    next.survey_questions[selectedCat].push({
      id: `Q_${Date.now().toString().slice(-4)}`,
      text: "",
      code: "1",
      sub: catSubs[0] || selectedCat,
    });
    setDraftConfig(next);
  };

  const removeQuestion = (idx: number) => {
    const next = structuredClone(draftConfig);
    next.survey_questions[selectedCat].splice(idx, 1);
    setDraftConfig(next);
  };

  return (
    <div className="space-y-5">
      <div className="hero-banner text-white rounded-2xl p-6 shadow-lg">
        <h1 className="text-2xl font-bold mb-1">🛠️ Kelola Pertanyaan, Dimensi, Sub-Dimensi & Opsi</h1>
        <p className="text-slate-200 text-xs">
          Edit teks pertanyaan, judul dimensi, sub-dimensi, dan opsi jawaban secara langsung. Perubahan disimpan ke Google Sheets (Konfigurasi_Survei).
        </p>
      </div>

      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900">
        📡 <b>Sumber Konfigurasi Aktif:</b> <code>{configSource}</code>
      </div>

      {statusMsg && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold border ${
            statusMsg.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* TABS */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "q", label: "📝 Edit Pertanyaan" },
          { id: "dim", label: "📁 Edit Judul Dimensi" },
          { id: "sub", label: "📌 Edit Sub-Dimensi" },
          { id: "opts", label: "🎛️ Edit Opsi Jawaban" },
          { id: "reset", label: "🔄 Reset Default" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id as typeof tab);
              setStatusMsg(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              tab === t.id
                ? "bg-blue-600 text-white"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EDIT PERTANYAAN */}
      {tab === "q" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {draftConfig.category_metadata[c]?.icon} {draftConfig.category_metadata[c]?.label || c} (
                  {(draftConfig.survey_questions[c] || []).length} butir)
                </option>
              ))}
            </select>
            <button
              onClick={addQuestion}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold"
            >
              ➕ Tambah Pertanyaan
            </button>
          </div>

          <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
            {catQuestions.map((q, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <input
                  value={q.id}
                  onChange={(e) => updateQuestion(idx, { id: e.target.value })}
                  className="md:col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-bold bg-white"
                  placeholder="Kode"
                />
                <input
                  value={q.text}
                  onChange={(e) => updateQuestion(idx, { text: e.target.value })}
                  className="md:col-span-5 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  placeholder="Teks pernyataan..."
                />
                <select
                  value={q.sub}
                  onChange={(e) => updateQuestion(idx, { sub: e.target.value })}
                  className="md:col-span-3 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                >
                  {catSubs.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="md:col-span-2 flex gap-1.5">
                  <select
                    value={q.code}
                    onChange={(e) => updateQuestion(idx, { code: e.target.value })}
                    className="flex-1 rounded-lg border border-slate-300 px-1.5 py-1.5 text-xs bg-white"
                  >
                    {responseCodes.map((rc) => (
                      <option key={rc} value={rc}>{rc}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => removeQuestion(idx)}
                    className="px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold"
                    title="Hapus"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            disabled={saving}
            onClick={() => persistConfig(draftConfig, "✅ Perubahan pertanyaan berhasil disimpan!")}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "💾 Simpan Perubahan Pertanyaan"}
          </button>
        </div>
      )}

      {/* TAB 2: EDIT JUDUL DIMENSI */}
      {tab === "dim" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          {categories.map((ck) => {
            const m = draftConfig.category_metadata[ck] || { label: ck, short: ck, icon: "📁", desc: "" };
            return (
              <div key={ck} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[11px] font-bold text-slate-400">Kunci: {ck}</div>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2">
                  <input
                    value={m.icon}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.category_metadata[ck].icon = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-1 rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-center bg-white"
                  />
                  <input
                    value={m.label}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.category_metadata[ck].label = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-7 rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold bg-white"
                    placeholder="Judul Dimensi"
                  />
                  <input
                    value={m.short}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.category_metadata[ck].short = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-4 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                    placeholder="Nama Singkat Grafik"
                  />
                </div>
                <textarea
                  rows={2}
                  value={m.desc}
                  onChange={(e) => {
                    const next = structuredClone(draftConfig);
                    next.category_metadata[ck].desc = e.target.value;
                    setDraftConfig(next);
                  }}
                  className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  placeholder="Deskripsi / Petunjuk"
                />
              </div>
            );
          })}
          <button
            disabled={saving}
            onClick={() => persistConfig(draftConfig, "✅ Judul dimensi berhasil disimpan!")}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "💾 Simpan Perubahan Judul Dimensi"}
          </button>
        </div>
      )}

      {/* TAB 3: EDIT SUB-DIMENSI */}
      {tab === "sub" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {Object.keys(draftConfig.subdimension_labels).map((sk) => {
              const lbl = draftConfig.subdimension_labels[sk];
              const pol = draftConfig.subdimension_polarity[sk] || "Favorable";
              return (
                <div key={sk} className="grid grid-cols-1 md:grid-cols-12 gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 items-center">
                  <div className="md:col-span-3 text-[11px] font-semibold text-slate-500 truncate" title={sk}>
                    {sk}
                  </div>
                  <input
                    value={lbl.en}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.subdimension_labels[sk].en = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-3 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  />
                  <input
                    value={lbl.id}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.subdimension_labels[sk].id = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-4 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  />
                  <select
                    value={pol}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.subdimension_polarity[sk] = e.target.value as Polarity;
                      setDraftConfig(next);
                    }}
                    className="md:col-span-2 rounded-lg border border-slate-300 px-2 py-1.5 text-xs bg-white"
                  >
                    <option value="Favorable">Favorable</option>
                    <option value="Unfavorable">Unfavorable</option>
                  </select>
                </div>
              );
            })}
          </div>
          <button
            disabled={saving}
            onClick={() => persistConfig(draftConfig, "✅ Perubahan sub-dimensi berhasil disimpan!")}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "💾 Simpan Perubahan Sub-Dimensi"}
          </button>
        </div>
      )}

      {/* TAB 4: EDIT OPSI JAWABAN */}
      {tab === "opts" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <select
            value={selectedRespCode}
            onChange={(e) => setSelectedRespCode(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white font-semibold"
          >
            {responseCodes.map((rc) => (
              <option key={rc} value={rc}>Kode Respons: {rc}</option>
            ))}
          </select>

          {selectedRespCode === "5M" ? (
            <div className="space-y-2">
              {draftConfig.pilihan_5m.map((opt, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    value={opt}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.pilihan_5m[idx] = e.target.value;
                      setDraftConfig(next);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => {
                      const next = structuredClone(draftConfig);
                      next.pilihan_5m.splice(idx, 1);
                      setDraftConfig(next);
                    }}
                    className="px-2.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const next = structuredClone(draftConfig);
                  next.pilihan_5m.push("Opsi Baru");
                  setDraftConfig(next);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold"
              >
                ➕ Tambah Opsi 5M
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {Object.entries(draftConfig.scoring_map[selectedRespCode] || {}).map(([optText, score], idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    value={optText}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      const entries = Object.entries(next.scoring_map[selectedRespCode]);
                      entries[idx] = [e.target.value, entries[idx][1]];
                      next.scoring_map[selectedRespCode] = Object.fromEntries(entries);
                      setDraftConfig(next);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={score}
                    onChange={(e) => {
                      const next = structuredClone(draftConfig);
                      next.scoring_map[selectedRespCode][optText] = Number(e.target.value);
                      setDraftConfig(next);
                    }}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-xs text-center font-bold"
                  />
                  <button
                    onClick={() => {
                      const next = structuredClone(draftConfig);
                      delete next.scoring_map[selectedRespCode][optText];
                      setDraftConfig(next);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  const next = structuredClone(draftConfig);
                  next.scoring_map[selectedRespCode][`Opsi Baru ${Date.now().toString().slice(-3)}`] = 0;
                  setDraftConfig(next);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold"
              >
                ➕ Tambah Opsi Jawaban
              </button>
            </div>
          )}

          <button
            disabled={saving}
            onClick={() => persistConfig(draftConfig, `✅ Opsi jawaban kode ${selectedRespCode} berhasil disimpan!`)}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {saving ? "Menyimpan..." : "💾 Simpan Opsi Jawaban"}
          </button>
        </div>
      )}

      {/* TAB 5: RESET DEFAULT */}
      {tab === "reset" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            ⚠️ Tindakan ini mengembalikan seluruh pertanyaan, judul dimensi, sub-dimensi, dan opsi jawaban ke standar bawaan. Data jawaban responden tidak akan terhapus.
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={confirmReset}
              onChange={(e) => setConfirmReset(e.target.checked)}
            />
            Saya yakin ingin mengembalikan seluruh konfigurasi ke default bawaan.
          </label>
          <button
            disabled={!confirmReset || saving}
            onClick={handleReset}
            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-semibold"
          >
            🔄 Reset ke Default Sekarang
          </button>
        </div>
      )}
    </div>
  );
}

