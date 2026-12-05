import { describe, expect, it } from "vitest";
import { numericStats, categoricalStats } from "@/lib/eda/stats";
import type { Row } from "@/lib/eda/types";

describe("numericStats", () => {
  it("computes descriptive statistics", () => {
    const rows: Row[] = [
      { v: 10 },
      { v: 20 },
      { v: 30 },
      { v: 40 },
      { v: null },
    ];
    const s = numericStats(rows, "v");
    expect(s.count).toBe(4);
    expect(s.missing).toBe(1);
    expect(s.mean).toBe(25);
    expect(s.median).toBe(25);
    expect(s.min).toBe(10);
    expect(s.max).toBe(40);
    // sample std dev of [10,20,30,40] = sqrt((( -15)^2 + (-5)^2 + 5^2 + 15^2)/3) = sqrt(500/3)
    expect(s.stdDev).toBeCloseTo(Math.sqrt(500 / 3), 6);
  });

  it("handles empty / all-missing numeric column", () => {
    const rows: Row[] = [{ v: null }, { v: "" }, { v: undefined }];
    const s = numericStats(rows, "v");
    expect(s.count).toBe(0);
    expect(s.missing).toBe(3);
    expect(s.mean).toBeNull();
    expect(s.median).toBeNull();
    expect(s.stdDev).toBeNull();
  });

  it("computes median for odd number of values", () => {
    const rows: Row[] = [{ v: 1 }, { v: 100 }, { v: 50 }];
    const s = numericStats(rows, "v");
    expect(s.median).toBe(50);
  });
});

describe("categoricalStats", () => {
  it("computes frequency summary", () => {
    const rows: Row[] = [
      { city: "Jakarta" },
      { city: "Bandung" },
      { city: "Jakarta" },
      { city: "Surabaya" },
      { city: null },
    ];
    const s = categoricalStats(rows, "city", 2);
    expect(s.missing).toBe(1);
    expect(s.uniqueCount).toBe(3);
    expect(s.topValues).toHaveLength(2);
    expect(s.topValues[0]).toEqual({ value: "Jakarta", count: 2, percent: 50 });
    expect(s.topValues[1].count).toBe(1);
  });
});
