import type { CorrelationMatrix, Row } from "./types";
import { toNumeric } from "./detect";

export function pearson(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return null;
  // Use pairwise arrays as given (caller should pass aligned pairs).
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const x = xs[i];
    const y = ys[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumXX += x * x;
    sumYY += y * y;
    count++;
  }
  if (count < 2) return null;
  const num = count * sumXY - sumX * sumY;
  const denX = count * sumXX - sumX * sumX;
  const denY = count * sumYY - sumY * sumY;
  const den = Math.sqrt(denX * denY);
  if (den === 0) return null;
  const r = num / den;
  // Clamp for floating point drift.
  return Math.max(-1, Math.min(1, r));
}

export function correlationMatrix(rows: Row[], numericColumns: string[]): CorrelationMatrix {
  const cols = numericColumns;
  const matrix: (number | null)[][] = cols.map(() => cols.map(() => null));

  // Pre-extract numeric columns as raw values (nullable) for pairwise alignment.
  const colValues: (number | null)[][] = cols.map((c) =>
    rows.map((r) => toNumeric(r[c])),
  );

  for (let i = 0; i < cols.length; i++) {
    matrix[i][i] = colValues[i].some((v) => v !== null) ? 1 : null;
    for (let j = i + 1; j < cols.length; j++) {
      const xs: number[] = [];
      const ys: number[] = [];
      for (let k = 0; k < rows.length; k++) {
        const x = colValues[i][k];
        const y = colValues[j][k];
        if (x !== null && y !== null) {
          xs.push(x);
          ys.push(y);
        }
      }
      const r = pearson(xs, ys);
      matrix[i][j] = r;
      matrix[j][i] = r;
    }
  }

  return { columns: cols, matrix };
}
