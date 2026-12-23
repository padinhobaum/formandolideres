// The Clima de Turma figures the coordination reads, worked out the same way as the website's administrative panel:
// averages per class, the change against the week before, and the plain-language insights.

export type ClimateRow = {
  id: string;
  user_id: string;
  class_name: string;
  mood_score: number;
  comment: string | null;
  created_at: string;
};

export type ClimateClassReport = {
  name: string;
  count: number;
  average: number;
  /** Change against the class's average in the week before, or null when it did not answer then. */
  delta: number | null;
  responses: { id: string; author: string; moodScore: number; comment: string | null; createdAt: string }[];
};

export type ClimateReport = {
  total: number;
  average: number | null;
  previousAverage: number | null;
  /** How many answers each face got, from 1 (Muito ruim) to 5 (Ótimo). */
  distribution: { score: number; count: number }[];
  /** Answers marked Muito ruim or Ruim. */
  alerts: number;
  classes: ClimateClassReport[];
  insights: string[];
};

/** The Monday (YYYY-MM-DD) of the week that holds `date` (YYYY-MM-DD). */
export function mondayOf(date: string): string {
  const day = new Date(`${date}T00:00:00Z`);
  const weekday = day.getUTCDay(); // 0 = Sunday
  day.setUTCDate(day.getUTCDate() + (weekday === 0 ? -6 : 1 - weekday));
  return day.toISOString().slice(0, 10);
}

/** The Monday `weeks` weeks away from the Monday `weekStart`. */
export function shiftWeek(weekStart: string, weeks: number): string {
  const day = new Date(`${weekStart}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + weeks * 7);
  return day.toISOString().slice(0, 10);
}

const mean = (rows: ClimateRow[]) =>
  rows.length > 0 ? rows.reduce((sum, row) => sum + row.mood_score, 0) / rows.length : null;

function byClass(rows: ClimateRow[]): Map<string, ClimateRow[]> {
  const classes = new Map<string, ClimateRow[]>();
  for (const row of rows) {
    const list = classes.get(row.class_name);
    if (list) list.push(row);
    else classes.set(row.class_name, [row]);
  }
  return classes;
}

export function buildClimateReport(
  current: ClimateRow[],
  previous: ClimateRow[],
  names: Record<string, string>,
): ClimateReport {
  const before = byClass(previous);
  const classes: ClimateClassReport[] = [...byClass(current)]
    .map(([name, rows]) => {
      const average = mean(rows) ?? 0;
      const earlier = mean(before.get(name) ?? []);
      return {
        name,
        count: rows.length,
        average,
        delta: earlier === null ? null : average - earlier,
        responses: [...rows]
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .map((row) => ({
            id: row.id,
            author: names[row.user_id] || "Líder",
            moodScore: row.mood_score,
            comment: row.comment?.trim() || null,
            createdAt: new Date(row.created_at).toISOString(),
          })),
      };
    })
    .sort((a, b) => b.average - a.average || a.name.localeCompare(b.name));

  const distribution = [1, 2, 3, 4, 5].map((score) => ({
    score,
    count: current.filter((row) => row.mood_score === score).length,
  }));
  const average = mean(current);
  const count = (score: number) => distribution.find((entry) => entry.score === score)?.count ?? 0;

  return {
    total: current.length,
    average,
    previousAverage: mean(previous),
    distribution,
    alerts: count(1) + count(2),
    classes,
    insights: average === null ? [] : climateInsights(average, classes, count(1)),
  };
}

// Averages as people here write them: 4.25 reads "4,3".
const points = (value: number) => value.toFixed(1).replace(".", ",");

function climateInsights(average: number, classes: ClimateClassReport[], veryBad: number): string[] {
  const list: string[] = [];
  const score = points(average);
  if (average >= 4) list.push(`Clima geral excelente esta semana (média ${score}/5).`);
  else if (average >= 3) list.push(`Clima geral positivo (média ${score}/5).`);
  else if (average >= 2) list.push(`Clima geral abaixo do ideal (média ${score}/5). Atenção recomendada.`);
  else list.push(`Clima geral preocupante (média ${score}/5). Intervenção recomendada.`);

  const best = classes[0];
  const worst = classes[classes.length - 1];
  if (best && best.average >= 4) list.push(`Sala com melhor clima: ${best.name} (${points(best.average)}/5).`);
  if (worst && worst !== best && worst.average < 3)
    list.push(`Sala com pior clima: ${worst.name} (${points(worst.average)}/5).`);

  for (const item of classes) {
    if (item.delta === null) continue;
    if (item.delta <= -1)
      list.push(
        `Sala ${item.name} teve queda significativa de ${points(Math.abs(item.delta))} pontos em relação à semana anterior.`,
      );
    else if (item.delta >= 1)
      list.push(
        `Sala ${item.name} teve melhora significativa de ${points(item.delta)} pontos em relação à semana anterior.`,
      );
  }

  if (veryBad > 0)
    list.push(
      veryBad === 1 ? "1 líder marcou “Muito ruim” esta semana." : `${veryBad} líderes marcaram “Muito ruim” esta semana.`,
    );
  return list;
}
