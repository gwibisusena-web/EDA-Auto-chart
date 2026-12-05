"use client";

import type { ColumnProfile } from "@/lib/eda/types";

const typeStyles: Record<string, string> = {
  numeric: "bg-blue-100 text-blue-800",
  categorical: "bg-emerald-100 text-emerald-800",
  datetime: "bg-violet-100 text-violet-800",
};

export function ColumnProfileTable({ columns }: { columns: ColumnProfile[] }) {
  if (columns.length === 0) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">3. Profil Kolom</h2>
      <p className="mt-1 text-sm text-slate-600">Tipe kolom terdeteksi otomatis (numeric / categorical / datetime).</p>
      <div className="table-scroll mt-4">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-3 py-2">Kolom</th>
              <th className="px-3 py-2">Tipe</th>
              <th className="px-3 py-2">Missing</th>
              <th className="px-3 py-2">Missing %</th>
              <th className="px-3 py-2">Unique</th>
            </tr>
          </thead>
          <tbody>
            {columns.map((c) => (
              <tr key={c.name} className="border-b border-slate-100 last:border-0">
                <td className="px-3 py-2 font-medium text-slate-800">{c.name}</td>
                <td className="px-3 py-2">
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${typeStyles[c.type] ?? "bg-slate-100 text-slate-700"}`}>
                    {c.type}
                  </span>
                </td>
                <td className="px-3 py-2 text-slate-700">{c.missingCount.toLocaleString("id-ID")}</td>
                <td className="px-3 py-2 text-slate-700">{c.missingPercent.toFixed(2)}%</td>
                <td className="px-3 py-2 text-slate-700">{c.uniqueCount.toLocaleString("id-ID")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
