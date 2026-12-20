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
