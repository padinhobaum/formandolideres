// The five answers of the Clima de Turma, the same faces and words as on the website and in the reports.
export const MOODS = [
  { score: 1, emoji: "😢", label: "Muito ruim" },
  { score: 2, emoji: "😕", label: "Ruim" },
  { score: 3, emoji: "😐", label: "Neutro" },
  { score: 4, emoji: "🙂", label: "Bom" },
  { score: 5, emoji: "😄", label: "Ótimo" },
] as const;

export type Mood = (typeof MOODS)[number];

export function moodFor(score: number): Mood {
  return MOODS.find((mood) => mood.score === score) ?? MOODS[2];
}

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** "14 – 20 de dez" for the week that starts on `weekStart` (YYYY-MM-DD, a Monday). */
export function weekRangeLabel(weekStart: string): string {
  const start = new Date(`${weekStart}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return "";
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  const month = (date: Date) => MONTHS[date.getUTCMonth()] ?? "";
  if (start.getUTCMonth() === end.getUTCMonth()) {
    return `${start.getUTCDate()} – ${end.getUTCDate()} de ${month(end)}`;
  }
  return `${start.getUTCDate()} de ${month(start)} – ${end.getUTCDate()} de ${month(end)}`;
}

export function initialsOf(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .slice(0, 2)
      .join("")
      .toUpperCase() || "FL"
  );
}

/** The Monday `weeks` weeks away from the Monday `weekStart` (YYYY-MM-DD). */
export function shiftWeek(weekStart: string, weeks: number): string {
  const day = new Date(`${weekStart}T00:00:00Z`);
  if (Number.isNaN(day.getTime())) return weekStart;
  day.setUTCDate(day.getUTCDate() + weeks * 7);
  return day.toISOString().slice(0, 10);
}

/** A class's or the school's average, as people here write it: 4.25 reads "4,3". */
export function averageLabel(average: number): string {
  return average.toFixed(1).replace(".", ",");
}

/** The face that stands for an average, the same cut-offs as the website's report. */
export function moodForAverage(average: number): Mood {
  return moodFor(average >= 4.5 ? 5 : average >= 3.5 ? 4 : average >= 2.5 ? 3 : average >= 1.5 ? 2 : 1);
}

export type Trend = "up" | "down" | "flat";

/** Which way an average moved against the week before; a tenth of a point either way counts as the same. */
export function trendOf(delta: number): Trend {
  return delta > 0.1 ? "up" : delta < -0.1 ? "down" : "flat";
}

/** "+0,5", "−1,2" or "0,0" for a change between two weeks. */
export function deltaLabel(delta: number): string {
  const size = averageLabel(Math.abs(delta));
  if (size === "0,0") return size;
  return `${delta > 0 ? "+" : "−"}${size}`;
}
