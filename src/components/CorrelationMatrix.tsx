"use client";

import type { CorrelationMatrix as CorrelationMatrixType } from "@/lib/eda/types";

function cellColor(value: number | null): string {
  if (value === null) return "bg-slate-50 text-slate-400";
  // Map -1..1 to red/blue-ish tint
  const v = Math.max(-1, Math.min(1, value));
  if (v >= 0) {
    // blue scale
    const alpha = 0.08 + v * 0.6;
    return `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
  }
  const alpha = 0.08 + Math.abs(v) * 0.6;
  return `rgba(220, 38, 38, ${alpha.toFixed(3)})`;
}

function textColor(value: number | null): string {
  if (value === null) return "#94a3b8";
  return Math.abs(value) > 0.55 ? "#ffffff" : "#0f172a";
}

export function CorrelationMatrix({ correlation }: { correlation: CorrelationMatrixType | null }) {
  if (!correlation || correlation.columns.length < 2) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">6. Korelasi Pearson</h2>
        <p className="mt-2 text-sm text-slate-500">
          Butuh minimal 2 kolom numerik untuk menampilkan matriks korelasi.
        </p>
      </div>
    );
  }

  const { columns, matrix } = correlation;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">6. Korelasi Pearson</h2>
      <p className="mt-1 text-sm text-slate-600">
        Korelasi antar kolom numerik (-1 sampai 1). Pairwise: baris dengan missing diabaikan per pasangan.
      </p>
      <div className="table-scroll mt-4">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr>
              <th className="border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                Kolom
              </th>
              {columns.map((c) => (
                <th
                  key={c}
                  className="border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-600"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {columns.map((rowName, i) => (
              <tr key={rowName}>
                <th className="border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-medium text-slate-700">
                  {rowName}
                </th>
                {columns.map((colName, j) => {
                  const v = matrix[i][j];
                  return (
                    <td
                      key={colName}
                      className="border border-slate-200 px-3 py-2 text-center font-mono text-xs"
                      style={{ backgroundColor: cellColor(v), color: textColor(v) }}
                      title={`${rowName} vs ${colName}: ${v === null ? "N/A" : v.toFixed(4)}`}
                    >
                      {v === null ? "-" : v.toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 rounded" style={{backgroundColor:"rgba(220,38,38,0.68)"}} /> Negatif</span>
        <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 rounded bg-slate-100 border" /> Dekat 0 / N/A</span>
        <span className="inline-flex items-center gap-1"><span className="inline-block h-3 w-3 rounded" style={{backgroundColor:"rgba(37,99,235,0.68)"}} /> Positif</span>
      </div>
    </div>
  );
}
