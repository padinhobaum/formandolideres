import { describe, expect, it } from "vitest";

import { buildClimateReport, type ClimateRow, mondayOf, shiftWeek } from "@/lib/climate-report";

let next = 0;
const row = (className: string, score: number, comment: string | null = null, user = "u1"): ClimateRow => ({
  id: `id-${(next += 1)}`,
  user_id: user,
  class_name: className,
  mood_score: score,
  comment,
  created_at: `2026-12-21T12:00:${String(next).padStart(2, "0")}Z`,
});

describe("Clima de Turma report for the coordination", () => {
  it("averages each class and orders the classes from best to worst", () => {
    const report = buildClimateReport([row("9A", 2), row("9A", 3), row("8B", 5)], [], {});
    expect(report.classes.map((item) => [item.name, item.average, item.count])).toEqual([
      ["8B", 5, 1],
      ["9A", 2.5, 2],
    ]);
    expect(report.total).toBe(3);
    expect(report.average).toBeCloseTo(10 / 3);
  });

  it("compares each class with its own average of the week before", () => {
    const report = buildClimateReport([row("9A", 2), row("8B", 4)], [row("9A", 4), row("9A", 5)], {});
    expect(report.classes.find((item) => item.name === "9A")?.delta).toBe(-2.5);
    expect(report.classes.find((item) => item.name === "8B")?.delta).toBeNull();
    expect(report.previousAverage).toBe(4.5);
  });

  it("counts Muito ruim and Ruim answers as alerts", () => {
    const report = buildClimateReport([row("9A", 1), row("9A", 2), row("9A", 3), row("8B", 5)], [], {});
    expect(report.alerts).toBe(2);
    expect(report.distribution).toEqual([
      { score: 1, count: 1 },
      { score: 2, count: 1 },
      { score: 3, count: 1 },
      { score: 4, count: 0 },
      { score: 5, count: 0 + 1 },
    ]);
  });

  it("names the leader on each answer and falls back to Líder", () => {
    const report = buildClimateReport([row("9A", 4, " Tudo bem ", "u1"), row("9A", 3, "  ", "u2")], [], { u1: "Ana" });
    const answers = report.classes[0]?.responses ?? [];
    expect(answers.map((item) => [item.author, item.comment]).sort()).toEqual([
      ["Ana", "Tudo bem"],
      ["Líder", null],
    ]);
  });

  it("writes the insights of the administrative panel", () => {
    const report = buildClimateReport([row("9A", 1), row("8B", 5)], [row("9A", 3)], {});
    expect(report.insights).toEqual([
      "Clima geral positivo (média 3,0/5).",
      "Sala com melhor clima: 8B (5,0/5).",
      "Sala com pior clima: 9A (1,0/5).",
      "Sala 9A teve queda significativa de 2,0 pontos em relação à semana anterior.",
      "1 líder marcou “Muito ruim” esta semana.",
    ]);
    expect(buildClimateReport([], [], {}).insights).toEqual([]);
  });

  it("finds the Monday of a week and moves between weeks", () => {
    expect(mondayOf("2026-12-27")).toBe("2026-12-21"); // a Sunday belongs to the week that started on Monday
    expect(mondayOf("2026-12-21")).toBe("2026-12-21");
    expect(shiftWeek("2026-12-21", -1)).toBe("2026-12-14");
    expect(shiftWeek("2026-12-28", 1)).toBe("2027-01-04");
  });
});
