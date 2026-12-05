# EDA & Auto-Chart Builder

Aplikasi web untuk **Exploratory Data Analysis (EDA)** cepat dan pembuatan chart otomatis dari dataset tabular. Upload file CSV/XLSX (atau pakai sample bawaan), lihat ringkasan kualitas data, statistik deskriptif, korelasi, lalu bangun visualisasi dengan rekomendasi tipe chart.

## Fitur

- **Upload dataset**: mendukung file `.csv` dan `.xlsx`.
- **Sample dataset bawaan** (di `public/samples/`):
  - `retail-sales.csv` — data penjualan ritel (tanggal, toko, region, kategori, unit, revenue, diskon, rating).
  - `campaign-metrics.xlsx` — metrik performa kampanye marketing (channel, impressions, clicks, spend, conversions, revenue).
- **Deteksi tipe kolom otomatis**: `numeric`, `categorical`, `datetime` (heuristik berbasis rasio nilai valid).
- **Ringkasan kualitas data**: jumlah baris, jumlah kolom, persentase missing values (sel kosong), jumlah baris duplikat.
- **Profil kolom**: tipe, missing count/%, unique count.
- **Statistik deskriptif (numerik)**: count, missing, mean, median, min, max, std dev (sample, n-1).
- **Ringkasan frekuensi (kategorikal/datetime)**: top values + persentase.
- **Matriks korelasi Pearson** antar kolom numerik (pairwise, missing diabaikan per pasangan).
- **Agregasi data**: `sum`, `mean`, `median`, `count` berdasarkan dimensi (group-by).
- **Auto-Chart Builder**:
  - Rekomendasi tipe chart (`bar`, `line`, `scatter`, `histogram`) berdasarkan tipe kolom X/Y.
  - Kontrol: tipe chart, kolom X/Y, fungsi agregasi, judul chart.
  - Export chart sebagai **PNG**.
- **Web Worker**: komputasi statistik dan agregasi dipindah ke Web Worker saat jumlah baris **> 5.000** agar UI tetap responsif.

## Tech Stack

- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS** untuk styling
- **Papa Parse** untuk parsing CSV
- **SheetJS (`xlsx`)** untuk parsing XLSX
- **Apache ECharts** untuk visualisasi chart
- **Vitest** untuk unit testing

## Arsitektur Singkat

```text
UI (src/app/page.tsx + src/components/*)
  -> useEda hook (src/hooks/useEda.ts)
      -> sync path (<= 5000 rows)  : src/lib/eda/*
      -> worker path (> 5000 rows) : src/lib/worker/client.ts -> eda.worker.ts -> src/lib/eda/*

src/lib/eda/ (pure functions, mudah di-unit-test)
  - types.ts        : tipe data bersama
  - detect.ts       : deteksi tipe kolom + profiling
  - quality.ts      : ringkasan kualitas dataset
  - stats.ts        : statistik deskriptif & frekuensi
  - correlation.ts  : korelasi Pearson + matrix
  - aggregate.ts    : agregasi group-by (sum/mean/median/count)
  - recommend.ts    : rekomendasi tipe chart
  - parse.ts        : parsing CSV/XLSX & loader sample
```

## Struktur Folder

```text
public/
  samples/
    retail-sales.csv
    campaign-metrics.xlsx
src/
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    AutoChartBuilder.tsx
    ColumnProfileTable.tsx
    CorrelationMatrix.tsx
    DataQualityPanel.tsx
    DatasetLoader.tsx
    StatsPanel.tsx
  hooks/
    useEda.ts
  lib/
    eda/
      aggregate.ts
      correlation.ts
      detect.ts
      index.ts
      parse.ts
      quality.ts
      recommend.ts
      stats.ts
      types.ts
    worker/
      client.ts
      eda.worker.ts
      protocol.ts
  __tests__/
    aggregate.test.ts
    correlation.test.ts
    detect.test.ts
    stats.test.ts
```

## Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+ (disarankan)
- npm

### Install

```bash
npm install
```

### Jalankan development server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### Menjalankan test

```bash
npm run test
```

Mode watch:

```bash
npm run test:watch
```

### Build produksi

```bash
npm run build
npm run start
```

## Catatan Desain

- **Deteksi tipe kolom**: kolom diklasifikasikan sebagai `numeric` jika >= 80% nilai non-missing valid sebagai angka; jika tidak, dicek sebagai `datetime` (format tanggal yang dikenali, tahun 1900–2200); sisanya `categorical`.
- **Missing value**: `null`, `undefined`, string kosong, atau whitespace-only.
- **Duplikat baris**: baris dianggap duplikat jika seluruh nilai kolom (setelah normalisasi sederhana) identik dengan baris yang sudah pernah muncul.
- **Korelasi**: Pearson, dihitung *pairwise* (hanya baris yang punya nilai valid pada kedua kolom). Nilai `null` jika variance nol / data tidak cukup.
- **Agregasi**: `sum/mean/median` mengabaikan nilai metric yang missing/non-numeric; `count` menghitung jumlah baris dalam grup.

## Batasan Versi Awal

- Dataset diproses **in-memory** di browser (belum cocok untuk file sangat besar / jutaan baris).
- Deteksi datetime berbasis heuristik (bukan parser format penuh untuk semua locale).
- Korelasi hanya **Pearson** untuk kolom numerik (belum ada Spearman/korelasi kategorikal).
- Histogram menggunakan binning sederhana (fixed bin count) di sisi client.
- Scatter plot merender maksimal **5.000 titik** pertama yang valid untuk menjaga performa.
- Belum ada persistensi dataset/session, autentikasi, atau kolaborasi.
- Export chart hanya **PNG** (belum SVG/CSV export hasil analitik).
- Belum ada pembersihan data lanjutan (imputasi, outlier handling, type override manual).

## Lisensi

Proyek contoh/internal. Sesuaikan lisensi sesuai kebutuhan Anda.
