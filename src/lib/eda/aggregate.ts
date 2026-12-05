import type { AggregateRequest, AggregateRow, Row } from "./types";
import { isMissing, normalizeValue, toNumeric } from "./detect";

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export function aggregateRows(rows: Row[], req: AggregateRequest): AggregateRow[] {
  const { dimension, metric, agg } = req;
  const groups = new Map<string, { values: number[]; count: number }>();

  for (const row of rows) {
    const dimRaw = row[dimension];
    const key = isMissing(dimRaw) ? "(missing)" : normalizeValue(dimRaw);
    let group = groups.get(key);
    if (!group) {
      group = { values: [], count: 0 };
      groups.set(key, group);
    }
    group.count += 1;

    if (agg === "count") {
      continue;
    }
    if (!metric) continue;
    const m = toNumeric(row[metric]);
    if (m !== null) {
      group.values.push(m);
    }
  }

  const result: AggregateRow[] = [];
  for (const [key, group] of groups.entries()) {
    let value: number;
    switch (agg) {
      case "count":
        value = group.count;
        break;
      case "sum":
        value = group.values.reduce((a, b) => a + b, 0);
        break;
      case "mean":
        value = group.values.length === 0 ? 0 : group.values.reduce((a, b) => a + b, 0) / group.values.length;
        break;
      case "median":
        value = group.values.length === 0 ? 0 : median(group.values);
        break;
      default: {
        const _exhaustive: never = agg;
        throw new Error(`Unsupported aggregation: ${_exhaustive}`);
      }
    }
    result.push({ key, value, count: group.count });
  }

  // Sort: numeric-looking keys numerically, else lexicographically. "(missing)" last.
  result.sort((a, b) => {
    if (a.key === "(missing)" && b.key !== "(missing)") return 1;
    if (b.key === "(missing)" && a.key !== "(missing)") return -1;
    const an = Number(a.key);
    const bn = Number(b.key);
    const aNum = Number.isFinite(an) && a.key.trim() !== "";
    const bNum = Number.isFinite(bn) && b.key.trim() !== "";
    if (aNum && bNum) return an - bn;
    return a.key.localeCompare(b.key, undefined, { sensitivity: "base", numeric: true });
  });

  return result;
}
