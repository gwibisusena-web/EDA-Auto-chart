import type { ChartRecommendation, ColumnType } from "./types";

export function recommendChart(
  xType: ColumnType | null,
  yType: ColumnType | null,
  hasY: boolean,
): ChartRecommendation {
  if (!xType) {
    return { type: "bar", reason: "Pilih kolom X untuk mulai membangun chart." };
  }

  // Single numeric column -> histogram
  if (!hasY || !yType) {
    if (xType === "numeric") {
      return { type: "histogram", reason: "Satu kolom numerik cocok ditampilkan sebagai histogram distribusi." };
    }
    return { type: "bar", reason: "Kolom kategorikal/datetime tunggal cocok ditampilkan sebagai bar count." };
  }

  if (xType === "datetime" && yType === "numeric") {
    return { type: "line", reason: "Datetime di X dan numerik di Y cocok untuk line chart tren waktu." };
  }
  if (xType === "numeric" && yType === "numeric") {
    return { type: "scatter", reason: "Dua kolom numerik cocok untuk scatter plot hubungan antar variabel." };
  }
  if (xType === "categorical" && yType === "numeric") {
    return { type: "bar", reason: "Kategori di X dan numerik di Y cocok untuk bar chart perbandingan." };
  }
  if (xType === "datetime" && yType !== "numeric") {
    return { type: "bar", reason: "Datetime di X dengan agregasi count cocok ditampilkan sebagai bar chart." };
  }
  if (xType === "numeric" && yType !== "numeric") {
    return { type: "bar", reason: "Gunakan bar chart untuk membandingkan nilai agregasi per kategori." };
  }
  // categorical/categorical or other combos
  return { type: "bar", reason: "Bar chart adalah pilihan aman untuk kombinasi kolom ini." };
}
