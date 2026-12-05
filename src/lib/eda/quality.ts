import type { DatasetQuality, Row } from "./types";
import { isMissing, normalizeValue, profileColumns } from "./detect";

export function countDuplicateRows(rows: Row[]): number {
  if (rows.length === 0) return 0;
  const columns = Object.keys(rows[0]);
  const seen = new Set<string>();
  let duplicates = 0;
  for (const row of rows) {
    // Build a stable key using column order from header.
    const key = columns.map((c) => normalizeValue(row[c])).join("\u001f");
    if (seen.has(key)) {
      duplicates++;
    } else {
      seen.add(key);
    }
  }
  return duplicates;
}

export function summarizeDataset(rows: Row[]): DatasetQuality {
  const columns = profileColumns(rows);
  const rowCount = rows.length;
  const columnCount = columns.length;
  let missingCells = 0;
  for (const row of rows) {
    for (const col of Object.keys(row)) {
      if (isMissing(row[col])) missingCells++;
    }
  }
  const totalCells = rowCount * columnCount;
  return {
    rowCount,
    columnCount,
    duplicateRowCount: countDuplicateRows(rows),
    missingCellPercent: totalCells === 0 ? 0 : (missingCells / totalCells) * 100,
    columns,
  };
}
