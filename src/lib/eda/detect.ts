import type { CellValue, ColumnProfile, ColumnType, Row } from "./types";

export function isMissing(value: CellValue): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  return false;
}

function isBooleanLike(value: CellValue): boolean {
  if (typeof value === "boolean") return true;
  if (typeof value === "string") {
    const v = value.trim().toLowerCase();
    return v === "true" || v === "false";
  }
  return false;
}

function parseNumeric(value: CellValue): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed === "") return null;
    // Reject strings that are clearly not plain numbers (but allow -1.2e3)
    if (!/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(trimmed)) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function parseDateValue(value: CellValue): Date | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "number") {
    // Avoid treating plain counts/years-as-numbers as dates.
    return null;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;

  // Accept common date formats: YYYY-MM-DD, YYYY/MM/DD, DD-MM-YYYY, MM/DD/YYYY, ISO datetime
  const dateLike =
    /^\d{4}[-/]\d{1,2}[-/]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(
      trimmed,
    ) ||
    /^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}([ T]\d{1,2}:\d{2}(:\d{2})?)?$/.test(trimmed);
  if (!dateLike) return null;

  const t = Date.parse(trimmed);
  if (Number.isNaN(t)) return null;
  const d = new Date(t);
  const year = d.getUTCFullYear();
  if (year < 1900 || year > 2200) return null;
  return d;
}

export function detectColumnType(values: CellValue[]): ColumnType {
  const nonMissing = values.filter((v) => !isMissing(v));
  if (nonMissing.length === 0) return "categorical";

  let numericCount = 0;
  let dateCount = 0;
  let booleanCount = 0;

  for (const v of nonMissing) {
    if (isBooleanLike(v)) {
      booleanCount++;
      continue;
    }
    const num = parseNumeric(v);
    if (num !== null) {
      numericCount++;
      continue;
    }
    const dt = parseDateValue(v);
    if (dt !== null) {
      dateCount++;
      continue;
    }
  }

  const total = nonMissing.length;
  const numericRatio = numericCount / total;
  const dateRatio = dateCount / total;
  const booleanRatio = booleanCount / total;

  if (numericRatio >= 0.8) return "numeric";
  if (dateRatio >= 0.8) return "datetime";
  if (booleanRatio >= 0.8) return "categorical";
  // If it's mostly numeric-ish but not enough, prefer numeric when clearly dominant.
  if (numericRatio >= 0.6 && numericRatio > dateRatio) return "numeric";
  if (dateRatio >= 0.6 && dateRatio > numericRatio) return "datetime";
  return "categorical";
}

export function toNumeric(value: CellValue): number | null {
  if (isMissing(value)) return null;
  return parseNumeric(value);
}

export function toDate(value: CellValue): Date | null {
  if (isMissing(value)) return null;
  return parseDateValue(value);
}

export function normalizeValue(value: CellValue): string {
  if (isMissing(value)) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value.trim();
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  return String(value);
}

export function profileColumns(rows: Row[]): ColumnProfile[] {
  if (rows.length === 0) return [];
  const columns = Object.keys(rows[0]);
  return columns.map((name) => {
    const values = rows.map((r) => r[name]);
    const missingCount = values.filter((v) => isMissing(v)).length;
    const nonMissing = values.filter((v) => !isMissing(v));
    const unique = new Set(nonMissing.map((v) => normalizeValue(v)));
    return {
      name,
      type: detectColumnType(values),
      missingCount,
      missingPercent: rows.length === 0 ? 0 : (missingCount / rows.length) * 100,
      uniqueCount: unique.size,
    };
  });
}
