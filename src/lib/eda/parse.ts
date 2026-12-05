import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { Row } from "./types";

function normalizeRows(rows: Record<string, unknown>[]): Row[] {
  // Ensure consistent keys across rows and convert undefined to null.
  const columns = Array.from(
    rows.reduce((set, row) => {
      Object.keys(row).forEach((k) => set.add(k));
      return set;
    }, new Set<string>()),
  );
  return rows.map((row) => {
    const out: Row = {};
    for (const col of columns) {
      const v = row[col];
      if (v === undefined) out[col] = null;
      else if (typeof v === "string") {
        const trimmed = v.trim();
        out[col] = trimmed === "" ? null : v;
      } else if (v === null || typeof v === "number" || typeof v === "boolean" || v instanceof Date) {
        out[col] = v as Row[string];
      } else {
        out[col] = String(v);
      }
    }
    return out;
  });
}

export async function parseCsvFile(file: File): Promise<Row[]> {
  const text = await file.text();
  return parseCsvText(text);
}

export function parseCsvText(text: string): Row[] {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false, // keep as strings; we detect types ourselves
    transformHeader: (h) => h.trim(),
  });
  if (result.errors.length > 0) {
    // Surface the first meaningful error; Papa may emit field mismatch warnings.
    const fatal = result.errors.find((e) => e.code !== "TooManyFields" && e.code !== "TooFewFields");
    if (fatal) {
      throw new Error(`CSV parse error: ${fatal.message} (row ${fatal.row ?? "?"})`);
    }
  }
  return normalizeRows(result.data);
}

export async function parseXlsxFile(file: File): Promise<Row[]> {
  const buffer = await file.arrayBuffer();
  return parseXlsxBuffer(buffer);
}

export function parseXlsxBuffer(buffer: ArrayBuffer): Row[] {
  const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: null,
    raw: true,
  });
  return normalizeRows(raw);
}

export async function parseFile(file: File): Promise<Row[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv")) return parseCsvFile(file);
  if (name.endsWith(".xlsx") || name.endsWith(".xls")) return parseXlsxFile(file);
  throw new Error("Format file tidak didukung. Gunakan .csv atau .xlsx.");
}

export async function loadSample(path: string): Promise<Row[]> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`Gagal memuat sample (${res.status}): ${path}`);
  }
  const lower = path.toLowerCase();
  if (lower.endsWith(".csv")) {
    const text = await res.text();
    return parseCsvText(text);
  }
  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const buffer = await res.arrayBuffer();
    return parseXlsxBuffer(buffer);
  }
  throw new Error(`Format sample tidak didukung: ${path}`);
}
