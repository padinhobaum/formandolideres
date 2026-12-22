import { expect, test } from "bun:test";

import { answer, UnexpectedAnswerError } from "./answer";

test("data passes through unchanged", () => {
  const me = { fullName: "Marina Albuquerque" };
  expect(answer(me)).toBe(me);
  expect(answer([])).toEqual([]);
});

test("a web page in place of data is refused", () => {
  expect(() => answer("<!doctype html><html></html>")).toThrow(UnexpectedAnswerError);
});

test("an empty answer is refused", () => {
  expect(() => answer(null)).toThrow(UnexpectedAnswerError);
  expect(() => answer(undefined)).toThrow(UnexpectedAnswerError);
});
