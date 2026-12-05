import { describe, expect, it } from "vitest";
import { detectColumnType, profileColumns } from "@/lib/eda/detect";
import type { Row } from "@/lib/eda/types";

describe("detectColumnType", () => {
  it("detects numeric columns from numbers and numeric strings", () => {
    expect(detectColumnType([1, 2, 3, 4.5])).toBe("numeric");
    expect(detectColumnType(["10", "20", "30", "40"])).toBe("numeric");
    expect(detectColumnType(["1", 2, "3.5", null])).toBe("numeric");
  });

  it("detects datetime columns from ISO-like date strings", () => {
    expect(detectColumnType(["2024-01-01", "2024-01-02", "2024-01-03"])).toBe("datetime");
    expect(detectColumnType(["2024/01/01", "2024/02/01", null, "2024/03/01"])).toBe("datetime");
  });

  it("detects categorical columns", () => {
    expect(detectColumnType(["Jakarta", "Bandung", "Surabaya"])).toBe("categorical");
    expect(detectColumnType(["A", "B", "A", "C"])).toBe("categorical");
  });

  it("falls back to categorical for mixed/ambiguous values", () => {
    expect(detectColumnType(["1", "apple", "2", "banana"])).toBe("categorical");
  });

  it("treats empty columns as categorical", () => {
    expect(detectColumnType([null, undefined, ""])).toBe("categorical");
  });
});

describe("profileColumns", () => {
  it("profiles column types and missing counts", () => {
    const rows: Row[] = [
      { city: "Jakarta", sales: 100, date: "2024-01-01" },
      { city: "Bandung", sales: 200, date: "2024-01-02" },
      { city: "", sales: null, date: "2024-01-03" },
    ];
    const profiles = profileColumns(rows);
    const byName = Object.fromEntries(profiles.map((p) => [p.name, p]));

    expect(byName.city.type).toBe("categorical");
    expect(byName.city.missingCount).toBe(1);

    expect(byName.sales.type).toBe("numeric");
    expect(byName.sales.missingCount).toBe(1);

    expect(byName.date.type).toBe("datetime");
    expect(byName.date.missingCount).toBe(0);
  });
});
