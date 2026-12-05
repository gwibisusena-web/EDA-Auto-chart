import type { AggregateRequest, AggregateRow, CategoricalStats, CorrelationMatrix, NumericStats, Row } from "@/lib/eda/types";

export type AnalyzePayload = {
  rows: Row[];
  numericColumns: string[];
  categoricalColumns: string[];
};

export type AnalyzeResult = {
  numericStats: NumericStats[];
  categoricalStats: CategoricalStats[];
  correlation: CorrelationMatrix;
};

export type WorkerRequest =
  | { id: number; kind: "analyze"; payload: AnalyzePayload }
  | { id: number; kind: "aggregate"; payload: { rows: Row[]; request: AggregateRequest } };

export type WorkerResponse =
  | { id: number; ok: true; kind: "analyze"; result: AnalyzeResult }
  | { id: number; ok: true; kind: "aggregate"; result: AggregateRow[] }
  | { id: number; ok: false; error: string };
