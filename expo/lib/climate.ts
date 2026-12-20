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
