import { describe, expect, it } from "vitest";

import { climateWeekStart } from "@/lib/climate-week";

describe("climateWeekStart", () => {
  it("gives the Monday of the current week", () => {
    expect(climateWeekStart(new Date("2026-12-16T15:00:00Z"))).toBe("2026-12-14");
  });

  it("keeps Sunday, the last day to answer, in the week that began on Monday", () => {
    expect(climateWeekStart(new Date("2026-12-20T23:40:00Z"))).toBe("2026-12-14");
  });

  it("follows the school's clock, not UTC, late on Sunday night", () => {
    // 02:30 UTC on Monday is still 23:30 on Sunday in São Paulo.
    expect(climateWeekStart(new Date("2026-12-21T02:30:00Z"))).toBe("2026-12-14");
    expect(climateWeekStart(new Date("2026-12-21T03:30:00Z"))).toBe("2026-12-21");
  });
});
