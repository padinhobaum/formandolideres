import { expect, test } from "bun:test";

import { initialsOf, moodFor, weekRangeLabel } from "./climate";

test("week label inside one month", () => {
  expect(weekRangeLabel("2026-12-14")).toBe("14 – 20 de dez");
});

test("week label across two months", () => {
  expect(weekRangeLabel("2026-12-28")).toBe("28 de dez – 3 de jan");
});

test("mood and initials", () => {
  expect(moodFor(4).label).toBe("Bom");
  expect(initialsOf("Arthur Scudeiro Gomes")).toBe("AS");
});

test("moving between weeks", () => {
  const { shiftWeek } = require("./climate") as typeof import("./climate");
  expect(shiftWeek("2026-12-21", -1)).toBe("2026-12-14");
  expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
});

test("averages, their faces and the change against the week before", () => {
  const { averageLabel, deltaLabel, moodForAverage, trendOf } = require("./climate") as typeof import("./climate");
  expect(averageLabel(4.25)).toBe("4,3");
  expect(moodForAverage(3.5).label).toBe("Bom");
  expect(moodForAverage(3.49).label).toBe("Neutro");
  expect(trendOf(0.1)).toBe("flat");
  expect(trendOf(0.2)).toBe("up");
  expect(trendOf(-0.5)).toBe("down");
  expect(deltaLabel(0.5)).toBe("+0,5");
  expect(deltaLabel(-1.25)).toBe("−1,3");
  expect(deltaLabel(0.02)).toBe("0,0");
});
