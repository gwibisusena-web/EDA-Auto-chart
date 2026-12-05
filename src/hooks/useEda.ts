"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { aggregateRows, correlationMatrix, numericStats, categoricalStats, recommendChart, summarizeDataset } from "@/lib/eda";
import type {
  AggregateRequest,
  AggregateRow,
  CategoricalStats,
  ChartRecommendation,
  ColumnProfile,
  CorrelationMatrix,
  DatasetQuality,
  NumericStats,
  Row,
} from "@/lib/eda";
import { analyzeInWorker, aggregateInWorker } from "@/lib/worker/client";

const WORKER_THRESHOLD = 5000;

export interface EdaState {
  rows: Row[];
  datasetName: string;
  quality: DatasetQuality | null;
  numericStats: NumericStats[];
  categoricalStats: CategoricalStats[];
  correlation: CorrelationMatrix | null;
  isLoading: boolean;
  isComputing: boolean;
  error: string | null;
}

export function useEda() {
  const [rows, setRows] = useState<Row[]>([]);
  const [datasetName, setDatasetName] = useState<string>("");
  const [quality, setQuality] = useState<DatasetQuality | null>(null);
  const [numStats, setNumStats] = useState<NumericStats[]>([]);
  const [catStats, setCatStats] = useState<CategoricalStats[]>([]);
  const [correlation, setCorrelation] = useState<CorrelationMatrix | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isComputing, setIsComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const loadRows = useCallback(async (nextRows: Row[], name: string) => {
    const reqId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    try {
      // Quality/typing is cheap enough; do it sync (it's a single pass) but guard with state.
      const q = summarizeDataset(nextRows);
      if (reqId !== requestIdRef.current) return;
      setRows(nextRows);
      setDatasetName(name);
      setQuality(q);
      setNumStats([]);
      setCatStats([]);
      setCorrelation(null);

      setIsComputing(true);
      const numericCols = q.columns.filter((c) => c.type === "numeric").map((c) => c.name);
      const catCols = q.columns.filter((c) => c.type !== "numeric").map((c) => c.name);

      if (nextRows.length > WORKER_THRESHOLD) {
        const result = await analyzeInWorker({ rows: nextRows, numericColumns: numericCols, categoricalColumns: catCols });
        if (reqId !== requestIdRef.current) return;
        setNumStats(result.numericStats);
        setCatStats(result.categoricalStats);
        setCorrelation(result.correlation);
      } else {
        const ns = numericCols.map((c) => numericStats(nextRows, c));
        const cs = catCols.map((c) => categoricalStats(nextRows, c));
        const corr = correlationMatrix(nextRows, numericCols);
        if (reqId !== requestIdRef.current) return;
        setNumStats(ns);
        setCatStats(cs);
        setCorrelation(corr);
      }
    } catch (e) {
      if (reqId !== requestIdRef.current) return;
      setError(e instanceof Error ? e.message : "Terjadi kesalahan saat memproses data.");
    } finally {
      if (reqId === requestIdRef.current) {
        setIsLoading(false);
        setIsComputing(false);
      }
    }
  }, []);

  const runAggregation = useCallback(
    async (request: AggregateRequest): Promise<AggregateRow[]> => {
      if (rows.length === 0) return [];
      if (rows.length > WORKER_THRESHOLD) {
        return aggregateInWorker(rows, request);
      }
      return aggregateRows(rows, request);
    },
    [rows],
  );

  const getRecommendation = useCallback(
    (x: string, y: string): ChartRecommendation => {
      const xType = quality?.columns.find((c) => c.name === x)?.type ?? null;
      const yType = y ? (quality?.columns.find((c) => c.name === y)?.type ?? null) : null;
      return recommendChart(xType, yType, Boolean(y));
    },
    [quality],
  );

  const columns: ColumnProfile[] = useMemo(() => quality?.columns ?? [], [quality]);

  return {
    rows,
    datasetName,
    quality,
    numericStats: numStats,
    categoricalStats: catStats,
    correlation,
    columns,
    isLoading,
    isComputing,
    error,
    loadRows,
    runAggregation,
    getRecommendation,
    workerThreshold: WORKER_THRESHOLD,
  };
}
