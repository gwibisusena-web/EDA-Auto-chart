"use client";

import { useState } from "react";
import type { CategoricalStats, NumericStats } from "@/lib/eda/types";

function fmt(n: number | null): string {
  if (n === null || Number.isNaN(n)) return "-";
  const abs = Math.abs(n);
  if (abs >= 1000) return n.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  if (Number.isInteger(n)) return n.toString();
  return n.toLocaleString("id-ID", { maximumFractionDigits: 4 });
}

export function StatsPanel({
  numericStats,
  categoricalStats,
}: {
  numericStats: NumericStats[];
  categoricalStats: CategoricalStats[];
}) {
  const [selectedCat, setSelectedCat] = useState<string>("");

  const activeCat =
    categoricalStats.find((c) => c.column === selectedCat) ?? categoricalStats[0] ?? null;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">4. Statistik Deskriptif (Numerik)</h2>
        <p className="mt-1 text-sm text-slate-600">Count, missing, mean, median, min, max, std dev.</p>
        {numericStats.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">Tidak ada kolom numerik terdeteksi.</p>
        ) : (
          <div className="table-scroll mt-4">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-3 py-2">Kolom</th>
                  <th className="px-3 py-2">Count</th>
                  <th className="px-3 py-2">Missing</th>
                  <th className="px-3 py-2">Mean</th>
                  <th className="px-3 py-2">Median</th>
                  <th className="px-3 py-2">Min</th>
                  <th className="px-3 py-2">Max</th>
                  <th className="px-3 py-2">Std Dev</th>
                </tr>
              </thead>
              <tbody>
                {numericStats.map((s) => (
                  <tr key={s.column} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-2 font-medium text-slate-800">{s.column}</td>
                    <td className="px-3 py-2">{s.count}</td>
                    <td className="px-3 py-2">{s.missing}</td>
                    <td className="px-3 py-2">{fmt(s.mean)}</td>
                    <td className="px-3 py-2">{fmt(s.median)}</td>
                    <td className="px-3 py-2">{fmt(s.min)}</td>
                    <td className="px-3 py-2">{fmt(s.max)}</td>
                    <td className="px-3 py-2">{fmt(s.stdDev)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">5. Frekuensi Kategorikal</h2>
            <p className="mt-1 text-sm text-slate-600">Top nilai untuk kolom kategorikal/datetime.</p>
          </div>
          {categoricalStats.length > 0 && (
            <select
              value={activeCat?.column ?? ""}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {categoricalStats.map((c) => (
                <option key={c.column} value={c.column}>
                  {c.column}
                </option>
              ))}
            </select>
          )}
        </div>

        {!activeCat ? (
          <p className="mt-4 text-sm text-slate-500">Tidak ada kolom kategorikal terdeteksi.</p>
        ) : (
          <div className="mt-4">
            <p className="mb-2 text-xs text-slate-500">
              Unique: {activeCat.uniqueCount.toLocaleString("id-ID")} &middot; Missing:{" "}
              {activeCat.missing.toLocaleString("id-ID")}
            </p>
            <div className="table-scroll">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Nilai</th>
                    <th className="px-3 py-2">Count</th>
                    <th className="px-3 py-2">Persen</th>
                  </tr>
                </thead>
                <tbody>
                  {activeCat.topValues.map((v) => (
                    <tr key={v.value} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2 font-medium text-slate-800">{v.value || "(empty)"}</td>
                      <td className="px-3 py-2">{v.count.toLocaleString("id-ID")}</td>
                      <td className="px-3 py-2">{v.percent.toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
