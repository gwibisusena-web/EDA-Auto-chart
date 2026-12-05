import { describe, expect, it } from "vitest";
import { pearson, correlationMatrix } from "@/lib/eda/correlation";
import type { Row } from "@/lib/eda/types";

describe("pearson", () => {
  it("returns 1 for perfect positive correlation", () => {
    expect(pearson([1, 2, 3, 4], [2, 4, 6, 8])).toBeCloseTo(1, 10);
  });

  it("returns -1 for perfect negative correlation", () => {
    expect(pearson([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1, 10);
  });

  it("returns null for zero variance", () => {
    expect(pearson([2, 2, 2, 2], [1, 2, 3, 4])).toBeNull();
  });

  it("returns near-zero for uncorrelated data", () => {
    const r = pearson([1, 2, 3, 4, 5], [5, 1, 4, 2, 3]);
    expect(r).not.toBeNull();
    expect(Math.abs(r!)).toBeLessThan(0.5);
  });
});

describe("correlationMatrix", () => {
  it("builds matrix for numeric columns with pairwise missing handling", () => {
    const rows: Row[] = [
      { a: 1, b: 10, c: 100 },
      { a: 2, b: 20, c: 200 },
      { a: 3, b: null, c: 300 },
      { a: 4, b: 40, c: 400 },
    ];
    const m = correlationMatrix(rows, ["a", "b", "c"]);
    expect(m.columns).toEqual(["a", "b", "c"]);
    expect(m.matrix).toHaveLength(3);
    // diagonal
    expect(m.matrix[0][0]).toBe(1);
    expect(m.matrix[1][1]).toBe(1);
    // a vs c perfect
    expect(m.matrix[0][2]).toBeCloseTo(1, 10);
    expect(m.matrix[2][0]).toBeCloseTo(1, 10);
    // a vs b uses pairwise complete (rows 0,1,3) => perfect
    expect(m.matrix[0][1]).toBeCloseTo(1, 10);
  });
});
