"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as echarts from "echarts";
import type { AggregateRequest, AggregateRow, AggFn, ChartRecommendation, ChartType, ColumnProfile, Row } from "@/lib/eda/types";
import { toNumeric } from "@/lib/eda/detect";

interface Props {
  rows: Row[];
  columns: ColumnProfile[];
  runAggregation: (request: AggregateRequest) => Promise<AggregateRow[]>;
  getRecommendation: (x: string, y: string) => ChartRecommendation;
}

const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: "bar", label: "Bar" },
  { value: "line", label: "Line" },
  { value: "scatter", label: "Scatter" },
  { value: "histogram", label: "Histogram" },
];

const AGG_FNS: { value: AggFn; label: string }[] = [
  { value: "sum", label: "Sum" },
  { value: "mean", label: "Mean" },
  { value: "median", label: "Median" },
  { value: "count", label: "Count" },
];

function defaultTitle(chartType: ChartType, x: string, y: string, agg: AggFn): string {
  if (!x) return "Chart";
  if (chartType === "histogram") return `Distribusi ${x}`;
  if (chartType === "scatter") return y ? `${y} vs ${x}` : `Scatter ${x}`;
  if (!y) return `Count per ${x}`;
  return `${agg.toUpperCase()}(${y}) per ${x}`;
}

function buildHistogram(values: number[], binCount = 10): { labels: string[]; counts: number[] } {
  if (values.length === 0) return { labels: [], counts: [] };
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return { labels: [String(min)], counts: [values.length] };
  }
  const width = (max - min) / binCount;
  const counts = Array.from({ length: binCount }, () => 0);
  for (const v of values) {
    let idx = Math.floor((v - min) / width);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  const labels = counts.map((_, i) => {
    const start = min + i * width;
    const end = i === binCount - 1 ? max : min + (i + 1) * width;
    const fmt = (n: number) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(2));
    return `${fmt(start)} - ${fmt(end)}`;
  });
  return { labels, counts };
}

export function AutoChartBuilder({ rows, columns, runAggregation, getRecommendation }: Props) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.EChartsType | null>(null);

  const [xCol, setXCol] = useState<string>("");
  const [yCol, setYCol] = useState<string>("");
  const [agg, setAgg] = useState<AggFn>("sum");
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [title, setTitle] = useState<string>("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [aggData, setAggData] = useState<AggregateRow[]>([]);
  const [chartError, setChartError] = useState<string | null>(null);
  const [isAggLoading, setIsAggLoading] = useState(false);

  // Initialize chart instance
  useEffect(() => {
    if (columns.length === 0) return;
    if (!chartRef.current) return;
    if (!chartInstance.current) {
      chartInstance.current = echarts.init(chartRef.current);
    }
    const onResize = () => chartInstance.current?.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chartInstance.current?.dispose();
      chartInstance.current = null;
    };
  }, [columns.length]);

  // Set sensible defaults when columns change
  useEffect(() => {
    if (columns.length === 0) return;
    setXCol((prev) => (prev && columns.some((c) => c.name === prev) ? prev : columns[0].name));
    setYCol((prev) => {
      if (prev && columns.some((c) => c.name === prev)) return prev;
      const numeric = columns.find((c) => c.type === "numeric");
      return numeric?.name ?? "";
    });
  }, [columns]);

  const recommendation: ChartRecommendation = useMemo(
    () => getRecommendation(xCol, yCol),
    [getRecommendation, xCol, yCol],
  );

  // Auto-apply recommendation when X/Y changes (unless user manually picked type? we keep simple: update on X/Y change)
  useEffect(() => {
    if (!xCol) return;
    const rec = getRecommendation(xCol, yCol);
    setChartType(rec.type);
    if (!titleTouched) {
      setTitle(defaultTitle(rec.type, xCol, yCol, agg));
    }
  }, [xCol, yCol, agg, getRecommendation, titleTouched]);

  // Keep title in sync when not touched
  useEffect(() => {
    if (!titleTouched) {
      setTitle(defaultTitle(chartType, xCol, yCol, agg));
    }
  }, [chartType, xCol, yCol, agg, titleTouched]);

  // Compute aggregated data when needed
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setChartError(null);
      if (!xCol || rows.length === 0) {
        setAggData([]);
        return;
      }
      if (chartType === "scatter" || chartType === "histogram") {
        setAggData([]);
        return;
      }
      // bar/line need aggregation
      setIsAggLoading(true);
      try {
        const req: AggregateRequest = {
          dimension: xCol,
          metric: yCol || undefined,
          agg: yCol ? agg : "count",
        };
        const data = await runAggregation(req);
        if (!cancelled) setAggData(data);
      } catch (e) {
        if (!cancelled) setChartError(e instanceof Error ? e.message : "Gagal agregasi data.");
      } finally {
        if (!cancelled) setIsAggLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [rows, xCol, yCol, agg, chartType, runAggregation]);

  // Render chart
  useEffect(() => {
    const chart = chartInstance.current;
    if (!chart) return;
    if (!xCol || rows.length === 0) {
      chart.clear();
      return;
    }

    const base = {
      animation: rows.length <= 5000,
      title: { text: title || defaultTitle(chartType, xCol, yCol, agg), left: "center", textStyle: { fontSize: 14 } },
      tooltip: { trigger: chartType === "scatter" ? "item" : "axis" },
      grid: { left: 60, right: 30, top: 50, bottom: 70 },
      toolbox: { feature: {} }, // we provide our own download button
    };

    try {
      if (chartType === "histogram") {
        const values: number[] = [];
        for (const r of rows) {
          const n = toNumeric(r[xCol]);
          if (n !== null) values.push(n);
        }
        const { labels, counts } = buildHistogram(values, 12);
        chart.setOption(
          {
            ...base,
            xAxis: { type: "category", data: labels, axisLabel: { rotate: 30, fontSize: 10 } },
            yAxis: { type: "value", name: "Frekuensi" },
            series: [{ type: "bar", data: counts, itemStyle: { color: "#2563eb" }, barMaxWidth: 40 }],
          },
          true,
        );
        return;
      }

      if (chartType === "scatter") {
        if (!yCol) {
          chart.clear();
          return;
        }
        const points: [number, number][] = [];
        const maxPoints = 5000;
        for (const r of rows) {
          const x = toNumeric(r[xCol]);
          const y = toNumeric(r[yCol]);
          if (x !== null && y !== null) {
            points.push([x, y]);
            if (points.length >= maxPoints) break;
          }
        }
        chart.setOption(
          {
            ...base,
            tooltip: { trigger: "item", formatter: (p: { value: [number, number] }) => `${xCol}: ${p.value[0]}<br/>${yCol}: ${p.value[1]}` },
            xAxis: { type: "value", name: xCol, nameLocation: "middle", nameGap: 35, scale: true },
            yAxis: { type: "value", name: yCol, nameLocation: "middle", nameGap: 45, scale: true },
            series: [{ type: "scatter", data: points, symbolSize: 8, itemStyle: { color: "#0f766e" } }],
          },
          true,
        );
        return;
      }

      // bar / line
      const labels = aggData.map((d) => d.key);
      const values = aggData.map((d) => d.value);
      const yLabel = yCol ? `${yCol ? agg.toUpperCase() : "COUNT"}(${yCol || "rows"})` : "Count";
      chart.setOption(
        {
          ...base,
          xAxis: { type: "category", data: labels, axisLabel: { rotate: labels.length > 12 ? 30 : 0, fontSize: 11 } },
          yAxis: { type: "value", name: yLabel },
          series: [
            {
              type: chartType === "line" ? "line" : "bar",
              data: values,
              smooth: chartType === "line",
              itemStyle: { color: "#2563eb" },
              lineStyle: chartType === "line" ? { width: 2, color: "#2563eb" } : undefined,
              areaStyle: chartType === "line" ? { color: "rgba(37,99,235,0.08)" } : undefined,
              barMaxWidth: 48,
            },
          ],
        },
        true,
      );
    } catch (e) {
      setChartError(e instanceof Error ? e.message : "Gagal merender chart.");
    }
  }, [rows, xCol, yCol, agg, chartType, title, aggData]);

  const handleDownload = () => {
    const chart = chartInstance.current;
    if (!chart) return;
    const url = chart.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: "#ffffff" });
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title || "chart").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase()}.png`;
    a.click();
  };

  const numericColumns = columns.filter((c) => c.type === "numeric");
  const showY = chartType !== "histogram";
  const showAgg = chartType === "bar" || chartType === "line";

  if (columns.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
        Muat dataset untuk mulai membangun chart.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">7. Auto-Chart Builder</h2>
          <p className="mt-1 text-sm text-slate-600">
            Pilih kolom, lalu sesuaikan tipe chart dan agregasi. Rekomendasi dibuat otomatis dari tipe kolom.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Download PNG
        </button>
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Kolom X</span>
          <select
            value={xCol}
            onChange={(e) => { setTitleTouched(false); setXCol(e.target.value); }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          >
            {columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Kolom Y {chartType === "histogram" ? "(tidak dipakai)" : ""}</span>
          <select
            value={yCol}
            onChange={(e) => { setTitleTouched(false); setYCol(e.target.value); }}
            disabled={!showY}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100"
          >
            <option value="">(tanpa Y / count)</option>
            {columns.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Agregasi</span>
          <select
            value={agg}
            onChange={(e) => { setTitleTouched(false); setAgg(e.target.value as AggFn); }}
            disabled={!showAgg}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 disabled:bg-slate-100"
          >
            {AGG_FNS.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Tipe Chart</span>
          <select
            value={chartType}
            onChange={(e) => { setTitleTouched(false); setChartType(e.target.value as ChartType); }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
          >
            {CHART_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-sm">
          <span className="mb-1 block font-medium text-slate-700">Judul Chart</span>
          <input
            value={title}
            onChange={(e) => { setTitle(e.target.value); setTitleTouched(true); }}
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2"
            placeholder="Judul chart"
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          Rekomendasi: {recommendation.type.toUpperCase()}
        </span>
        <span className="text-slate-500">{recommendation.reason}</span>
        {isAggLoading && <span className="text-slate-500">Mengagregasi data...</span>}
      </div>

      {chartError && (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{chartError}</p>
      )}

      {chartType === "scatter" && numericColumns.length < 2 && (
        <p className="mt-3 text-sm text-amber-700">Scatter butuh dua kolom numerik (X dan Y).</p>
      )}

      <div className="mt-4">
        <div ref={chartRef} className="h-[420px] w-full" />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Catatan: scatter dibatasi 5.000 titik pertama yang valid untuk menjaga performa render.
      </p>
    </div>
  );
}
