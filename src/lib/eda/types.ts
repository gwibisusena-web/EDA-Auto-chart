export type CellValue = string | number | boolean | Date | null | undefined;
export type Row = Record<string, CellValue>;
export type ColumnType = "numeric" | "categorical" | "datetime";

export interface ColumnProfile {
  name: string;
  type: ColumnType;
  missingCount: number;
  missingPercent: number; // 0..100
  uniqueCount: number;
}

export interface DatasetQuality {
  rowCount: number;
  columnCount: number;
  duplicateRowCount: number;
  missingCellPercent: number; // overall % missing cells across dataset
  columns: ColumnProfile[];
}

export interface NumericStats {
  column: string;
  count: number;
  missing: number;
  mean: number | null;
  median: number | null;
  min: number | null;
  max: number | null;
  stdDev: number | null; // sample standard deviation (n-1)
}

export interface CategoryFrequency {
  value: string;
  count: number;
  percent: number; // 0..100 of non-missing
}

export interface CategoricalStats {
  column: string;
  missing: number;
  uniqueCount: number;
  topValues: CategoryFrequency[];
}

export interface CorrelationMatrix {
  columns: string[];
  matrix: (number | null)[][]; // null when undefined (e.g. zero variance)
}

export type AggFn = "sum" | "mean" | "median" | "count";

export interface AggregateRequest {
  dimension: string;
  metric?: string;
  agg: AggFn;
}

export interface AggregateRow {
  key: string;
  value: number;
  count: number;
}

export type ChartType = "bar" | "line" | "scatter" | "histogram";

export interface ChartRecommendation {
  type: ChartType;
  reason: string;
}
