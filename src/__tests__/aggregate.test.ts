import { describe, expect, it } from "vitest";
import { aggregateRows } from "@/lib/eda/aggregate";
import type { Row } from "@/lib/eda/types";

const rows: Row[] = [
  { region: "West", sales: 100 },
  { region: "East", sales: 200 },
  { region: "West", sales: 50 },
  { region: "East", sales: null },
  { region: "West", sales: 150 },
];

describe("aggregateRows", () => {
  it("aggregates sum by dimension", () => {
    const result = aggregateRows(rows, { dimension: "region", metric: "sales", agg: "sum" });
    expect(result).toEqual([
      { key: "East", value: 200, count: 2 },
      { key: "West", value: 300, count: 3 },
    ]);
  });

  it("aggregates mean by dimension (ignoring missing metric)", () => {
    const result = aggregateRows(rows, { dimension: "region", metric: "sales", agg: "mean" });
    expect(result.find((r) => r.key === "East")?.value).toBe(200); // only 200 counted
    expect(result.find((r) => r.key === "West")?.value).toBe(100);
  });

  it("aggregates median by dimension", () => {
    const result = aggregateRows(rows, { dimension: "region", metric: "sales", agg: "median" });
    expect(result.find((r) => r.key === "West")?.value).toBe(100);
  });

  it("aggregates count by dimension", () => {
    const result = aggregateRows(rows, { dimension: "region", agg: "count" });
    expect(result).toEqual([
      { key: "East", value: 2, count: 2 },
      { key: "West", value: 3, count: 3 },
    ]);
  });

  it("handles missing dimension as (missing)", () => {
    const data: Row[] = [
      { region: null, sales: 10 },
      { region: "A", sales: 20 },
    ];
    const result = aggregateRows(data, { dimension: "region", metric: "sales", agg: "sum" });
    expect(result.find((r) => r.key === "(missing)")?.value).toBe(10);
  });
});
