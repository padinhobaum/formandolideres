import { expect, test } from "bun:test";

import { dayLabel, durationLabel, timeAgo } from "./dates";

const now = new Date("2026-12-20T12:00:00Z");

test("timeAgo counts minutes, hours and days, then names the date", () => {
  expect(timeAgo("2026-12-20T11:59:40Z", now)).toBe("agora");
  expect(timeAgo("2026-12-20T11:55:00Z", now)).toBe("há 5 min");
  expect(timeAgo("2026-12-20T09:00:00Z", now)).toBe("há 3 h");
  expect(timeAgo("2026-12-19T10:00:00Z", now)).toBe("ontem");
  expect(timeAgo("2026-12-16T12:00:00Z", now)).toBe("há 4 dias");
  expect(timeAgo("2025-03-12T15:00:00Z", now)).toBe("12 de mar. de 2025");
});

test("dayLabel reads the calendar day without shifting it", () => {
  expect(dayLabel("2026-03-12")).toBe("qui., 12 de mar.");
});

test("durationLabel formats minutes and hours", () => {
  expect(durationLabel(754)).toBe("12:34");
  expect(durationLabel(5400)).toBe("1h30");
  expect(durationLabel(null)).toBeNull();
});
