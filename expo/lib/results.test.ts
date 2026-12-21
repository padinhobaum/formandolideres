import { expect, test } from "bun:test";

import { insights, unseenResults } from "./results";

test("grades of 7 and shares of 70% count as strengths", () => {
  const { strengths, improvements } = insights({
    avgGeneral: 7,
    avgCommunication: 6.9,
    pctEnvironment: 70,
    pctInformed: 69,
    pctSpace: 100,
  });
  expect(strengths).toEqual([
    "Boa avaliação geral dos alunos",
    "Contribui para um ambiente agradável",
    "Abre espaço para demandas dos colegas",
  ]);
  expect(improvements).toEqual([
    "Invista em melhorar a comunicação com a turma",
    "Compartilhe mais informações sobre eventos do colégio",
  ]);
});

test("the results pop-up shows only for releases the leader was not told about", () => {
  expect(unseenResults(["a", "b"], ["a"])).toEqual(["b"]);
  expect(unseenResults(["a"], ["a", "z"])).toEqual([]);
  expect(unseenResults([], [])).toEqual([]);
});
