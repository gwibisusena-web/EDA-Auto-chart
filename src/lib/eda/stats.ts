import type { CategoricalStats, CategoryFrequency, ColumnProfile, NumericStats, Row } from "./types";
import { isMissing, normalizeValue, toNumeric } from "./detect";

export function numericStats(rows: Row[], column: string): NumericStats {
  const values: number[] = [];
  let missing = 0;
  for (const row of rows) {
    const raw = row[column];
    if (isMissing(raw)) {
      missing++;
      continue;
    }
    const n = toNumeric(raw);
    if (n === null) {
      // Non-numeric in a numeric column is treated as missing for numeric stats.
      missing++;
      continue;
    }
    values.push(n);
  }

  const count = values.length;
  if (count === 0) {
    return { column, count: 0, missing, mean: null, median: null, min: null, max: null, stdDev: null };
  }

  let sum = 0;
  let min = values[0];
  let max = values[0];
  for (const v of values) {
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const mean = sum / count;

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  let stdDev: number | null = null;
  if (count >= 2) {
    let varianceSum = 0;
    for (const v of values) {
      const diff = v - mean;
      varianceSum += diff * diff;
    }
    stdDev = Math.sqrt(varianceSum / (count - 1)); // sample std dev
  }

  return { column, count, missing, mean, median, min, max, stdDev };
}

export function categoricalStats(rows: Row[], column: string, topN = 10): CategoricalStats {
  const counts = new Map<string, number>();
  let missing = 0;
  for (const row of rows) {
    const raw = row[column];
    if (isMissing(raw)) {
      missing++;
      continue;
    }
    const key = normalizeValue(raw);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const nonMissingTotal = rows.length - missing;
  const topValues: CategoryFrequency[] = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, topN)
    .map(([value, count]) => ({
      value,
      count,
      percent: nonMissingTotal === 0 ? 0 : (count / nonMissingTotal) * 100,
    }));

  return {
    column,
    missing,
    uniqueCount: counts.size,
    topValues,
  };
}

export function computeNumericStats(rows: Row[], profiles: ColumnProfile[]): NumericStats[] {
  return profiles.filter((p) => p.type === "numeric").map((p) => numericStats(rows, p.name));
}

export function computeCategoricalStats(
  rows: Row[],
  profiles: ColumnProfile[],
  topN = 10,
): CategoricalStats[] {
  return profiles
    .filter((p) => p.type === "categorical" || p.type === "datetime")
    .map((p) => categoricalStats(rows, p.name, topN));
}
