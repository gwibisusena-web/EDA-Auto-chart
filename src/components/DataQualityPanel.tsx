"use client";

import type { DatasetQuality } from "@/lib/eda/types";

interface Props {
  quality: DatasetQuality | null;
  datasetName: string;
  isComputing: boolean;
  totalRows: number;
  workerThreshold: number;
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function DataQualityPanel({ quality, datasetName, isComputing, totalRows, workerThreshold }: Props) {
  if (!quality) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
        Muat dataset untuk melihat ringkasan kualitas data.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">2. Ringkasan Kualitas Data</h2>
          <p className="mt-1 text-sm text-slate-600">
            Dataset: <span className="font-medium text-slate-800">{datasetName}</span>
            {totalRows > workerThreshold && (
              <span className="ml-2 inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                &gt; {workerThreshold.toLocaleString("id-ID")} baris: komputasi statistik/agregasi via Web Worker
              </span>
            )}
          </p>
        </div>
        {isComputing && (
          <span className="text-sm text-slate-500">Menghitung statistik...</span>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Jumlah Baris" value={quality.rowCount.toLocaleString("id-ID")} />
        <StatCard label="Jumlah Kolom" value={quality.columnCount.toLocaleString("id-ID")} />
        <StatCard
          label="Missing Values"
          value={`${quality.missingCellPercent.toFixed(2)}%`}
          hint="Persentase sel kosong dari total sel"
        />
        <StatCard
          label="Baris Duplikat"
          value={quality.duplicateRowCount.toLocaleString("id-ID")}
          hint="Berdasarkan kesamaan seluruh kolom"
        />
      </div>
    </div>
  );
}
