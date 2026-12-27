import { expect, test } from "bun:test";

import { typedSoFar } from "./typing";

test("closes a bold mark that is still being written", () => {
  expect(typedSoFar("Fale com **calma** sempre", 13)).toBe("Fale com **ca**");
});

test("never ends on a loose mark", () => {
  expect(typedSoFar("Fale com **calma**", 10)).toBe("Fale com ");
});

test("returns the whole answer at the end", () => {
  expect(typedSoFar("Pronto, *líder*!", 99)).toBe("Pronto, *líder*!");
});
