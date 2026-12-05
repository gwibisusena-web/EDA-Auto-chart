"use client";

import { AutoChartBuilder } from "@/components/AutoChartBuilder";
import { ColumnProfileTable } from "@/components/ColumnProfileTable";
import { CorrelationMatrix } from "@/components/CorrelationMatrix";
import { DataQualityPanel } from "@/components/DataQualityPanel";
import { DatasetLoader } from "@/components/DatasetLoader";
import { StatsPanel } from "@/components/StatsPanel";
import { useEda } from "@/hooks/useEda";

export default function Home() {
  const eda = useEda();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-blue-700">Next.js + TypeScript + ECharts</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            EDA & Auto-Chart Builder
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">
            Upload dataset CSV/XLSX, lihat kualitas data, statistik deskriptif, korelasi, lalu bangun chart
            secara interaktif dengan rekomendasi otomatis.
          </p>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <DatasetLoader onLoad={eda.loadRows} isLoading={eda.isLoading} />

        {eda.error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {eda.error}
          </div>
        )}

        <DataQualityPanel
          quality={eda.quality}
          datasetName={eda.datasetName}
          isComputing={eda.isComputing}
          totalRows={eda.rows.length}
          workerThreshold={eda.workerThreshold}
        />

        {eda.quality && (
          <>
            <ColumnProfileTable columns={eda.columns} />
            <StatsPanel numericStats={eda.numericStats} categoricalStats={eda.categoricalStats} />
            <CorrelationMatrix correlation={eda.correlation} />
            <AutoChartBuilder
              rows={eda.rows}
              columns={eda.columns}
              runAggregation={eda.runAggregation}
              getRecommendation={eda.getRecommendation}
            />
          </>
        )}

        <footer className="pb-4 pt-2 text-center text-xs text-slate-500">
          Komputasi statistik & agregasi dipindah ke Web Worker otomatis saat dataset &gt; 5.000 baris.
        </footer>
      </main>
    </div>
  );
}
