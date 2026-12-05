"use client";

import { useRef, useState } from "react";
import { parseFile, loadSample } from "@/lib/eda/parse";
import type { Row } from "@/lib/eda/types";

interface Props {
  onLoad: (rows: Row[], name: string) => Promise<void> | void;
  isLoading: boolean;
}

const SAMPLES = [
  { label: "Retail Sales (CSV)", path: "/samples/retail-sales.csv" },
  { label: "Campaign Metrics (XLSX)", path: "/samples/campaign-metrics.xlsx" },
];

export function DatasetLoader({ onLoad, isLoading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLocalError(null);
    try {
      const rows = await parseFile(file);
      if (rows.length === 0) {
        setLocalError("File kosong atau tidak memiliki baris data.");
        return;
      }
      await onLoad(rows, file.name);
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Gagal membaca file.");
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const handleSample = async (path: string, label: string) => {
    setLocalError(null);
    setLoadingSample(path);
    try {
      const rows = await loadSample(path);
      await onLoad(rows, label);
    } catch (e) {
      setLocalError(e instanceof Error ? e.message : "Gagal memuat sample.");
    } finally {
      setLoadingSample(null);
    }
  };

  const busy = isLoading || loadingSample !== null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">1. Muat Dataset</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload file <span className="font-medium">.csv</span> atau{" "}
            <span className="font-medium">.xlsx</span>, atau pakai sample bawaan.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className={`inline-flex cursor-pointer items-center rounded-lg px-4 py-2 text-sm font-medium text-white ${busy ? "bg-slate-400" : "bg-slate-900 hover:bg-slate-800"}`}>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              disabled={busy}
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            {isLoading ? "Memproses..." : "Upload CSV / XLSX"}
          </label>
          {SAMPLES.map((s) => (
            <button
              key={s.path}
              type="button"
              disabled={busy}
              onClick={() => handleSample(s.path, s.label)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingSample === s.path ? "Memuat..." : s.label}
            </button>
          ))}
        </div>
      </div>
      {localError && (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{localError}</p>
      )}
    </div>
  );
}
